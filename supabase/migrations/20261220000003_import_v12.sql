-- Run over a trusted database connection. No browser role can import.
create function sok_private.import_v12(p_shop uuid, backup jsonb, apply boolean default false)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  payment public.receipts%rowtype;
  invoice record;
  remaining numeric;
  allocated numeric;
  sale_code text;
  errors jsonb;
  report jsonb;
  section text;
begin
  perform 1 from public.shops where id = p_shop for no key update;
  if not found then raise exception 'Unknown destination shop'; end if;
  if exists (select 1 from public.carriers where shop_id = p_shop)
     or exists (select 1 from public.farmers where shop_id = p_shop)
     or exists (select 1 from public.customers where shop_id = p_shop)
     or exists (select 1 from public.audit_events where shop_id = p_shop) then
    raise exception 'Import requires an empty shop';
  end if;
  foreach section in array array['carriers','farmers','customers','trips','ships','invoices','receipts','settlements','audit'] loop
    if jsonb_typeof(backup->section) is distinct from 'array' then
      raise exception 'Invalid backup section %', section;
    end if;
  end loop;
  if jsonb_typeof(backup->'settings') is distinct from 'object' then
    raise exception 'Invalid backup settings';
  end if;

  begin
    update public.shops set name = backup->'settings'->>'shopName',
      default_price = (backup->'settings'->>'defaultPrice')::numeric where id = p_shop;

    insert into public.carriers(shop_id, code, name, phone)
      select p_shop, id, name, nullif(btrim(phone), '')
      from jsonb_to_recordset(backup->'carriers') as x(id text, name text, phone text);
    insert into public.farmers(shop_id, code, name, origin)
      select p_shop, id, name, nullif(btrim(origin), '')
      from jsonb_to_recordset(backup->'farmers') as x(id text, name text, origin text);
    insert into public.customers(shop_id, code, name, phone)
      select p_shop, id, name, nullif(btrim(phone), '')
      from jsonb_to_recordset(backup->'customers') as x(id text, name text, phone text);
    insert into public.trips(shop_id, code, carrier_id, arrival_date)
      select p_shop, x.id, c.id, x.date
      from jsonb_to_recordset(backup->'trips') as x(id text, date date, "carrierId" text)
      left join public.carriers c on c.shop_id = p_shop and c.code = x."carrierId";
    insert into public.shipments(shop_id, code, trip_id, farmer_id, received_bags)
      select p_shop, x.id, t.id, f.id, x.recv
      from jsonb_to_recordset(backup->'ships') as x(id text, date date, "tripId" text, "carrierId" text, "farmerId" text, recv integer)
      left join public.carriers c on c.shop_id = p_shop and c.code = x."carrierId"
      left join public.trips t on t.shop_id = p_shop and t.code = x."tripId" and t.carrier_id = c.id and t.arrival_date = x.date
      left join public.farmers f on f.shop_id = p_shop and f.code = x."farmerId";
    if exists (
      select 1 from jsonb_array_elements(backup->'trips') t
      where (select array_agg(s.code order by s.code) from public.shipments s join public.trips tr
        on tr.shop_id = s.shop_id and tr.id = s.trip_id
        where tr.shop_id = p_shop and tr.code = t->>'id')
      is distinct from (select array_agg(value order by value) from jsonb_array_elements_text(t->'shipIds'))
      or jsonb_array_length(t->'shipIds') is null or jsonb_array_length(t->'shipIds') = 0
    ) then raise exception 'Trip shipment references cannot be reconciled'; end if;

    insert into public.invoices(shop_id, code, customer_id, sold_at)
      select p_shop, x.id, c.id, (x.date + x.time) at time zone 'Africa/Casablanca'
      from jsonb_to_recordset(backup->'invoices') as x(id text, date date, time time, "customerId" text)
      left join public.customers c on c.shop_id = p_shop and c.code = x."customerId";
    for item in select value from jsonb_array_elements(backup->'invoices') loop
      if jsonb_typeof(item->'lines') is distinct from 'array' or jsonb_array_length(item->'lines') = 0 then
        raise exception 'Missing lines for invoice %', item->>'id';
      end if;
      insert into public.invoice_lines(shop_id, invoice_id, shipment_id, bags, kg, price_per_kg)
        select p_shop, i.id, s.id, x.bags, x.kg, x.price
        from jsonb_to_recordset(item->'lines') as x("shipId" text, bags integer, kg numeric, price numeric)
        join public.invoices i on i.shop_id = p_shop and i.code = item->>'id'
        left join public.shipments s on s.shop_id = p_shop and s.code = x."shipId";
    end loop;

    insert into public.receipts(shop_id, code, customer_id, received_at, amount, method, note)
      select p_shop, x.id, c.id, (x.date + x.time) at time zone 'Africa/Casablanca', x.amount,
        case x.method when 'نقدي' then 'cash' when 'تحويل بنكي' then 'bank_transfer' when 'شيك' then 'cheque' end, x.note
      from jsonb_to_recordset(backup->'receipts') as x(id text, date date, time time, "customerId" text, amount numeric, method text, note text)
      left join public.customers c on c.shop_id = p_shop and c.code = x."customerId";
    for payment in select * from public.receipts where shop_id = p_shop
      order by received_at, coalesce(note like 'عند البيع · %', false) desc, length(code), code
    loop
      remaining := payment.amount;
      if payment.note like 'عند البيع · %' then
        sale_code := substring(payment.note from length('عند البيع · ') + 1);
        select id into strict invoice from public.invoices where shop_id = p_shop and code = sale_code
          and customer_id = payment.customer_id and sold_at = payment.received_at;
        insert into public.receipt_allocations values (p_shop, payment.id, invoice.id, remaining);
      else
        for invoice in select b.invoice_id, b.debt from public.invoice_balances b
          join public.invoices i on (i.shop_id, i.id) = (b.shop_id, b.invoice_id)
          where b.shop_id = p_shop and b.customer_id = payment.customer_id and b.debt > 0
            and b.sold_at <= payment.received_at order by b.sold_at, length(i.code), i.code
        loop
          exit when remaining <= 0;
          allocated := least(remaining, invoice.debt);
          insert into public.receipt_allocations values (p_shop, payment.id, invoice.invoice_id, allocated);
          remaining := remaining - allocated;
        end loop;
      end if;
    end loop;

    insert into public.settlements(shop_id, code, shipment_id, settled_at, kind, amount, note)
      select p_shop, x.id, case when t.id is not null then s.id end, (x.date + x.time) at time zone 'Africa/Casablanca', x.type, x.amount, x.note
      from jsonb_to_recordset(backup->'settlements') as x(id text, date date, time time, "shipId" text, "carrierId" text, amount numeric, type text, note text)
      left join public.carriers c on c.shop_id = p_shop and c.code = x."carrierId"
      left join public.shipments s on s.shop_id = p_shop and s.code = x."shipId"
      left join public.trips t on t.shop_id = p_shop and t.id = s.trip_id and t.carrier_id = c.id
      order by x.date, x.time, length(x.id), x.id;

    insert into public.audit_events(shop_id, code, occurred_at, action, reference_code, detail)
      select p_shop, x.id, (x.date + x.time) at time zone 'Africa/Casablanca', x.action, x.ref, x.detail
      from jsonb_to_recordset(backup->'audit') as x(id text, date date, time time, action text, ref text, detail text);

    select coalesce(jsonb_agg(issue), '[]') into errors from (
      select jsonb_build_object('code', i.code, 'field', 'paid', 'expected', x.paid, 'actual', b.paid) issue
      from jsonb_to_recordset(backup->'invoices') as x(id text, paid numeric)
      join public.invoices i on i.shop_id = p_shop and i.code = x.id
      join public.invoice_balances b on (b.shop_id, b.invoice_id) = (i.shop_id, i.id) where x.paid is distinct from b.paid
      union all
      select jsonb_build_object('code', c.code, 'field', 'credit', 'expected', x.credit, 'actual', b.credit)
      from jsonb_to_recordset(backup->'customers') as x(id text, credit numeric)
      join public.customers c on c.shop_id = p_shop and c.code = x.id
      join public.customer_balances b on (b.shop_id, b.customer_id) = (c.shop_id, c.id) where x.credit is distinct from b.credit
      union all
      select jsonb_build_object('code', s.code, 'field', 'sold', 'expected', x.sold, 'actual', b.sold_bags)
      from jsonb_to_recordset(backup->'ships') as x(id text, sold bigint)
      join public.shipments s on s.shop_id = p_shop and s.code = x.id
      join public.shipment_balances b on (b.shop_id, b.shipment_id) = (s.shop_id, s.id) where x.sold is distinct from b.sold_bags
    ) reconciliation;
    report := jsonb_build_object('reconciled', errors = '[]', 'issues', errors,
      'applied', apply is true and errors = '[]',
      'shipments', jsonb_array_length(backup->'ships'), 'invoices', jsonb_array_length(backup->'invoices'),
      'receipts', jsonb_array_length(backup->'receipts'), 'settlements', jsonb_array_length(backup->'settlements'));
    if apply is not true or errors <> '[]' then
      raise sqlstate 'SK001';
    end if;
    return report;
  exception when sqlstate 'SK001' then
    return report;
  end;
end;
$$;
revoke all on function sok_private.import_v12(uuid, jsonb, boolean) from public, anon, authenticated, service_role;
