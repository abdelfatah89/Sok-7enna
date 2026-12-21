-- Run with psql -v ON_ERROR_STOP=1 on a disposable migrated Supabase database.
begin;
set local plpgsql.check_asserts = on;

-- A composite foreign key can use the leading columns of a wider index
-- in either order when all key columns are tested for equality.
do $$
declare
  missing text;
begin
  select string_agg(f.conname, ', ') into missing
  from pg_constraint f
  where f.contype = 'f' and f.connamespace = 'public'::regnamespace
    and f.conrelid in (
      'public.shop_members'::regclass, 'public.farmers'::regclass, 'public.customers'::regclass,
      'public.carriers'::regclass, 'public.trips'::regclass, 'public.shipments'::regclass,
      'public.invoices'::regclass, 'public.invoice_lines'::regclass, 'public.receipts'::regclass,
      'public.receipt_allocations'::regclass, 'public.settlements'::regclass, 'public.audit_events'::regclass
    ) and not exists (
      select from pg_index i
      where i.indrelid = f.conrelid and i.indisvalid and i.indpred is null
        and i.indnkeyatts >= cardinality(f.conkey)
        and i.indkey[0:cardinality(f.conkey)-1] @> f.conkey
    );
  assert missing is null, 'Missing foreign key indexes on ' || missing;
end;
$$;

insert into auth.users (id) values ('10000000-0000-0000-0000-000000000001');
set local role service_role;

do $$
declare
  shop uuid;
  other_shop uuid;
  carrier uuid;
  farmer uuid;
  farmer2 uuid;
  trip uuid;
  lot uuid;
  lot2 uuid;
  buyer uuid;
  buyer2 uuid;
  sale uuid;
  sale2 uuid;
  sale3 uuid;
  payment uuid;
  payment2 uuid;
begin
  insert into public.shops (name) values ('حناء') returning id into shop;
  insert into public.shops (name) values ('Other') returning id into other_shop;
  insert into public.shop_members (shop_id, user_id)
    values (shop, '10000000-0000-0000-0000-000000000001');

  insert into public.carriers (shop_id, code, name) values (shop, 'C01', 'Carrier') returning id into carrier;
  begin
    insert into public.trips (shop_id, code, carrier_id, arrival_date)
      values (other_shop, 'TR-1', carrier, current_date);
    raise exception 'Cross-shop trip accepted';
  exception when foreign_key_violation then null;
  end;

  insert into public.farmers (shop_id, code, name) values (shop, 'F01', 'A') returning id into farmer;
  insert into public.farmers (shop_id, code, name) values (shop, 'F02', 'B') returning id into farmer2;
  insert into public.trips (shop_id, code, carrier_id, arrival_date)
    values (shop, 'TR-1', carrier, current_date) returning id into trip;
  insert into public.shipments (shop_id, code, trip_id, farmer_id, received_bags)
    values (shop, 'SH-1', trip, farmer, 3) returning id into lot;
  insert into public.shipments (shop_id, code, trip_id, farmer_id, received_bags)
    values (shop, 'SH-2', trip, farmer2, 5) returning id into lot2;
  begin
    insert into public.shipments (shop_id, code, trip_id, farmer_id, received_bags)
      values (shop, 'SH-3', trip, farmer, 1);
    raise exception 'Duplicate farmer accepted';
  exception when unique_violation then null;
  end;

  insert into public.customers (shop_id, code, name) values (shop, 'CU-1', 'A') returning id into buyer;
  insert into public.customers (shop_id, code, name) values (shop, 'CU-2', 'B') returning id into buyer2;
  insert into public.invoices (shop_id, code, customer_id) values (shop, 'IV-1', buyer) returning id into sale;
  insert into public.invoices (shop_id, code, customer_id) values (shop, 'IV-2', buyer) returning id into sale2;
  insert into public.invoices (shop_id, code, customer_id) values (shop, 'IV-3', buyer2) returning id into sale3;
  insert into public.invoice_lines (shop_id, invoice_id, shipment_id, bags, kg, price_per_kg)
    values (shop, sale, lot, 3, 2.5, 72.5), (shop, sale, lot2, 1, 10, 72),
           (shop, sale2, lot2, 1, 1.25, 10.02), (shop, sale3, lot2, 1, 1, 20);
  begin
    insert into public.invoice_lines (shop_id, invoice_id, shipment_id, bags, kg, price_per_kg)
      values (shop, sale, lot2, 1, 10, 72);
    raise exception 'Duplicate shipment line accepted';
  exception when unique_violation then null;
  end;
  assert (select total = 12.53 from public.invoice_balances where invoice_id = sale2), 'Rounding';
  begin
    insert into public.invoice_lines (shop_id, invoice_id, shipment_id, bags, kg, price_per_kg)
      values (shop, sale2, lot, 1, 10, 72);
    raise exception 'Oversell accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.settlements (shop_id, code, shipment_id, kind, amount)
      values (shop, 'ST-1', lot2, 'handoff', 1);
    raise exception 'Handoff before sell-out accepted';
  exception when check_violation then null;
  end;
  insert into public.settlements (shop_id, code, shipment_id, kind, amount, note)
    values (shop, 'ST-1', lot, 'handoff', 100.25, null), (shop, 'ST-2', lot, 'claim', 10, 'Weight');
  insert into public.settlements (shop_id, code, shipment_id, kind, amount, note)
    values (shop, 'ST-4', lot2, 'claim', 800, 'Early claim');
  assert (select status = 'active' and due = 0 and bags_left = 2
          from public.shipment_balances where shipment_id = lot2), 'Early claim';
  assert (select status = 'ready' and due = 71 and gross = 181.25
          from public.shipment_balances where shipment_id = lot), 'Carrier balance';
  assert (select debt = 901.25 from public.invoice_balances where invoice_id = sale), 'Unpaid sale';
  assert not exists (select from public.receipts where shop_id = shop), 'Settlement created cash';
  begin
    insert into public.settlements (shop_id, code, shipment_id, kind, amount)
      values (shop, 'ST-3', lot, 'handoff', 71.01);
    raise exception 'Excess handoff accepted';
  exception when check_violation then null;
  end;
  insert into public.settlements (shop_id, code, shipment_id, kind, amount)
    values (shop, 'ST-3', lot, 'handoff', 71);
  assert (select status = 'settled' from public.shipment_balances where shipment_id = lot);

  insert into public.receipts (shop_id, code, customer_id, amount, method)
    values (shop, 'RC-1', buyer, 100.25, 'cash') returning id into payment;
  insert into public.receipts (shop_id, code, customer_id, amount, method)
    values (shop, 'RC-2', buyer, 818.53, 'bank_transfer') returning id into payment2;
  insert into public.receipt_allocations (shop_id, receipt_id, invoice_id, amount)
    values (shop, payment, sale, 100.25);
  begin
    insert into public.receipt_allocations (shop_id, receipt_id, invoice_id, amount)
      values (shop, payment, sale2, 1);
    raise exception 'Receipt reused beyond its value';
  exception when check_violation then null;
  end;
  begin
    insert into public.receipt_allocations (shop_id, receipt_id, invoice_id, amount)
      values (shop, payment2, sale3, 1);
    raise exception 'Payment allocated to another customer';
  exception when check_violation then null;
  end;
  begin
    insert into public.receipt_allocations (shop_id, receipt_id, invoice_id, amount)
      values (shop, payment2, sale, 801.01);
    raise exception 'Overpaid invoice';
  exception when check_violation then null;
  end;
  insert into public.receipt_allocations (shop_id, receipt_id, invoice_id, amount)
    values (shop, payment2, sale, 801), (shop, payment2, sale2, 12.53);
  assert (select debt = 0 and credit = 5 from public.customer_balances where customer_id = buyer);
  insert into public.audit_events (shop_id, code, action, reference_code, detail)
    values (shop, 'AU-1', 'Sale', 'IV-1', 'Test');
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
do $$
declare
  relation_name text;
  visible boolean;
begin
  assert (select count(*) = 1 from public.shops), 'Shop membership filtering';
  assert exists (select from public.customer_balances where credit = 5), 'Member balance access';
  begin
    insert into public.shop_members (shop_id, user_id) select id, auth.uid() from public.shops;
    raise exception 'Browser can grant membership';
  exception when insufficient_privilege then null;
  end;
  foreach relation_name in array array[
    'shops', 'shop_members', 'farmers', 'carriers', 'customers', 'trips', 'shipments',
    'invoices', 'invoice_lines', 'receipts', 'receipt_allocations', 'settlements',
    'audit_events', 'invoice_balances', 'customer_balances', 'shipment_balances'
  ] loop
    perform set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
    execute format('select exists(select from public.%I)', relation_name) into visible;
    assert visible, 'Member cannot see ' || relation_name;
    perform set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
    execute format('select exists(select from public.%I)', relation_name) into visible;
    assert not visible, 'Non-member can see ' || relation_name;
    assert not has_table_privilege('anon', 'public.' || relation_name, 'SELECT');
    assert not has_table_privilege('authenticated', 'public.' || relation_name, 'INSERT,UPDATE,DELETE');
  end loop;
end;
$$;

rollback;
