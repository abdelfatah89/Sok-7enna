-- Serialize the shop's short posting transactions. Existing triggers remain
-- the final stock, settlement and allocation checks.
create table sok_private.post_requests (
  shop_id uuid not null references public.shops(id),
  request_id uuid not null,
  actor_id uuid not null,
  operation text not null,
  payload jsonb not null,
  code text not null,
  primary key (shop_id, request_id)
);

create function sok_private.next_code(p_table regclass, p_shop uuid, p_prefix text)
returns text language plpgsql set search_path = '' as $$
declare
  next_number bigint;
begin
  execute format(
    'select coalesce(max(substring(code from length($2) + 1)::bigint), 0) + 1
     from %s where shop_id = $1 and code ~ (''^'' || $2 || ''[0-9]{1,17}$'')', p_table
  ) into next_number using p_shop, p_prefix;
  return p_prefix || case when p_prefix in ('C', 'F', 'CU-') and next_number < 10 then '0' else '' end || next_number;
end;
$$;

create function sok_private.post_ledger(
  p_shop uuid, p_request uuid, p_operation text, p_data jsonb
) returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  previous sok_private.post_requests%rowtype;
  code text;
  reference text;
  label text;
  buyer uuid;
  carrier uuid;
  parent uuid;
  receipt uuid;
  shipment_code text;
  shipment_base text;
  suffix integer;
  entry record;
  amount numeric;
  paid numeric;
  stamp timestamptz;
  arrival date;
begin
  perform 1 from public.shop_members where shop_id = p_shop and user_id = actor for key share;
  if not found then
    raise insufficient_privilege using message = 'Shop membership required';
  end if;
  perform 1 from public.shops where id = p_shop for no key update;

  select * into previous from sok_private.post_requests
    where shop_id = p_shop and request_id = p_request;
  if found then
    if (previous.actor_id, previous.operation, previous.payload)
       is distinct from (actor, p_operation, p_data) then
      raise unique_violation using message = 'Request ID already used';
    end if;
    return previous.code;
  end if;

  case p_operation
  when 'arrival' then
    label := 'وصول رحلة';
    arrival := (p_data->>'date')::date;
    select id into strict carrier from public.carriers where carriers.shop_id = p_shop and carriers.code = p_data->>'carrierId';
    if jsonb_typeof(p_data->'rows') is distinct from 'array' or jsonb_array_length(p_data->'rows') < 1 then
      raise check_violation using message = 'Arrival requires shipments';
    end if;
    code := sok_private.next_code('public.trips', p_shop, 'TR-');
    insert into public.trips(shop_id, code, carrier_id, arrival_date)
      values (p_shop, code, carrier, arrival) returning id into parent;
    for entry in select * from jsonb_to_recordset(p_data->'rows') as x("farmerId" text, bags integer)
    loop
      shipment_base := 'SH-' || to_char(arrival, 'YYMMDD') || '-' || (p_data->>'carrierId') || '-' || entry."farmerId";
      shipment_code := shipment_base;
      suffix := 2;
      while exists (select 1 from public.shipments s where s.shop_id = p_shop and s.code = shipment_code) loop
        shipment_code := shipment_base || '-' || suffix;
        suffix := suffix + 1;
      end loop;
      insert into public.shipments(shop_id, code, trip_id, farmer_id, received_bags)
        values (p_shop, shipment_code, parent, (select id from public.farmers f where f.shop_id = p_shop and f.code = entry."farmerId"), entry.bags);
    end loop;
  when 'sale' then
    label := 'فاتورة بيع';
    select id into strict buyer from public.customers where customers.shop_id = p_shop and customers.code = p_data->>'customerId';
    if jsonb_typeof(p_data->'lines') is distinct from 'array' or jsonb_array_length(p_data->'lines') < 1 then
      raise check_violation using message = 'Sale requires lines';
    end if;
    stamp := ((p_data->>'date')::date + (statement_timestamp() at time zone 'Africa/Casablanca')::time) at time zone 'Africa/Casablanca';
    code := sok_private.next_code('public.invoices', p_shop, 'IV-');
    insert into public.invoices(shop_id, code, customer_id, sold_at)
      values (p_shop, code, buyer, stamp) returning id into parent;
    insert into public.invoice_lines(shop_id, invoice_id, shipment_id, bags, kg, price_per_kg)
      select p_shop, parent, (select s.id from public.shipments s where s.shop_id = p_shop and s.code = line."shipId"),
             line.bags, line.kg, line.price
      from jsonb_to_recordset(p_data->'lines') as line("shipId" text, bags integer, kg numeric, price numeric);
    paid := (p_data->>'paid')::numeric;
    if paid is null or paid = 'NaN' or paid < 0 or paid <> round(paid, 2) then
      raise check_violation using message = 'Invalid amount paid';
    end if;
    if paid > 0 then
      insert into public.receipts(shop_id, code, customer_id, received_at, amount, method, note)
        values (p_shop, sok_private.next_code('public.receipts', p_shop, 'RC-'), buyer, stamp, paid, 'cash', 'عند البيع · ' || code)
        returning id into receipt;
      insert into public.receipt_allocations values (p_shop, receipt, parent, paid);
    end if;
  when 'collection' then
    label := 'تحصيل';
    select id into strict buyer from public.customers where customers.shop_id = p_shop and customers.code = p_data->>'customerId';
    amount := round((p_data->>'amount')::numeric, 2);
    code := sok_private.next_code('public.receipts', p_shop, 'RC-');
    insert into public.receipts(shop_id, code, customer_id, amount, method, note)
      values (p_shop, code, buyer, amount, p_data->>'method', nullif(btrim(p_data->>'note'), '')) returning id into receipt;
    for entry in select b.invoice_id, b.debt from public.invoice_balances b
      join public.invoices i on (i.shop_id, i.id) = (b.shop_id, b.invoice_id)
      where b.shop_id = p_shop and b.customer_id = buyer and b.debt > 0
      order by b.sold_at, length(i.code), i.code
    loop
      exit when amount <= 0;
      paid := least(amount, entry.debt);
      insert into public.receipt_allocations values (p_shop, receipt, entry.invoice_id, paid);
      amount := amount - paid;
    end loop;
  when 'settlement' then
    label := case when p_data->>'kind' = 'claim' then 'مطالبة غير نقدية' else 'تسليم لناقل' end;
    reference := p_data->>'shipId';
    code := sok_private.next_code('public.settlements', p_shop, 'ST-');
    insert into public.settlements(shop_id, code, shipment_id, kind, amount, note)
      values (p_shop, code, (select s.id from public.shipments s where s.shop_id = p_shop and s.code = reference),
              p_data->>'kind', (p_data->>'amount')::numeric, nullif(btrim(p_data->>'note'), ''));
  when 'contact' then
    label := 'تسجيل جهة اتصال';
    case p_data->>'kind'
    when 'carriers' then
      code := sok_private.next_code('public.carriers', p_shop, 'C');
      insert into public.carriers(shop_id, code, name, phone) values (p_shop, code, btrim(p_data->>'name'), nullif(btrim(p_data->>'info'), ''));
    when 'farmers' then
      code := sok_private.next_code('public.farmers', p_shop, 'F');
      insert into public.farmers(shop_id, code, name, origin) values (p_shop, code, btrim(p_data->>'name'), nullif(btrim(p_data->>'info'), ''));
    when 'customers' then
      code := sok_private.next_code('public.customers', p_shop, 'CU-');
      insert into public.customers(shop_id, code, name, phone) values (p_shop, code, btrim(p_data->>'name'), nullif(btrim(p_data->>'info'), ''));
    else raise check_violation using message = 'Invalid contact type';
    end case;
  when 'settings' then
    label := 'تعديل إعدادات';
    code := 'SETTINGS';
    update public.shops set name = btrim(p_data->>'name'), default_price = (p_data->>'price')::numeric where id = p_shop;
  else raise check_violation using message = 'Invalid ledger operation';
  end case;

  insert into public.audit_events(shop_id, code, actor_id, action, reference_code, detail)
    values (p_shop, sok_private.next_code('public.audit_events', p_shop, 'AU-'), actor, label, code,
            coalesce(reference, p_data->>'name', p_data->>'customerId', p_data->>'carrierId', ''));
  insert into sok_private.post_requests values (p_shop, p_request, actor, p_operation, p_data, code);
  return code;
end;
$$;
-- The API wrapper uses caller permissions; the guarded worker lives in the
-- private schema, outside the schemas exposed to PostgREST.
create function public.post_ledger(p_shop uuid, p_request uuid, p_operation text, p_data jsonb)
returns text language sql security invoker set search_path = '' as $$
  select sok_private.post_ledger(p_shop, p_request, p_operation, p_data);
$$;
grant usage on schema sok_private to authenticated;
revoke all on function sok_private.post_ledger(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function sok_private.post_ledger(uuid, uuid, text, jsonb) to authenticated;
revoke all on function public.post_ledger(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.post_ledger(uuid, uuid, text, jsonb) to authenticated;
revoke all on function sok_private.next_code(regclass, uuid, text) from public;
