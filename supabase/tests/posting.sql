begin;
set local plpgsql.check_asserts = on;

insert into auth.users(id) values
  ('20000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002');
insert into public.shops(id, name) values
  ('20000000-0000-0000-0000-000000000011', 'Test shop'),
  ('20000000-0000-0000-0000-000000000012', 'Other shop');
insert into public.shop_members values
  ('20000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = '20000000-0000-0000-0000-000000000001';
do $$
declare
  shop constant uuid := '20000000-0000-0000-0000-000000000011';
  other constant uuid := '20000000-0000-0000-0000-000000000012';
  arrival constant jsonb := '{"date":"2020-01-01","carrierId":"C01","rows":[{"farmerId":"F01","bags":2},{"farmerId":"F02","bags":1}]}';
  sale constant jsonb := '{"date":"2020-01-01","customerId":"CU-01","paid":10,"lines":[{"shipId":"SH-200101-C01-F01","bags":2,"kg":10,"price":5}]}';
  request_id uuid := gen_random_uuid();
  ledger jsonb;
begin
  perform public.post_ledger(shop, gen_random_uuid(), 'contact', '{"kind":"carriers","name":"Carrier"}');
  perform public.post_ledger(shop, gen_random_uuid(), 'contact', '{"kind":"farmers","name":"Farmer"}');
  perform public.post_ledger(shop, gen_random_uuid(), 'contact', '{"kind":"farmers","name":"Second"}');
  perform public.post_ledger(shop, gen_random_uuid(), 'contact', '{"kind":"customers","name":"Buyer"}');
  assert public.post_ledger(shop, request_id, 'arrival', arrival) = 'TR-1';
  assert public.post_ledger(shop, request_id, 'arrival', arrival) = 'TR-1';
  begin
    perform public.post_ledger(shop, request_id, 'arrival', arrival || '{"date":"2020-01-03"}');
    raise exception 'Reused request accepted a different payload';
  exception when unique_violation then null; end;
  begin
    perform public.post_ledger(shop, gen_random_uuid(), 'arrival', '{"date":"2020-01-01","carrierId":"C01","rows":[]}');
    raise exception 'Empty arrival was accepted';
  exception when check_violation then null; end;
  assert public.post_ledger(shop, gen_random_uuid(), 'sale', sale) = 'IV-1';
  begin
    perform public.post_ledger(shop, gen_random_uuid(), 'sale', sale);
    raise exception 'Oversale was accepted';
  exception when check_violation then null; end;
  perform public.post_ledger(shop, gen_random_uuid(), 'sale',
    '{"date":"2020-01-02","customerId":"CU-01","paid":0,"lines":[{"shipId":"SH-200101-C01-F02","bags":1,"kg":5,"price":5}]}');
  perform public.post_ledger(shop, gen_random_uuid(), 'settlement', '{"shipId":"SH-200101-C01-F01","amount":30,"kind":"handoff"}');
  perform public.post_ledger(shop, gen_random_uuid(), 'settlement', '{"shipId":"SH-200101-C01-F01","amount":3,"kind":"claim","note":"Claim"}');
  perform public.post_ledger(shop, gen_random_uuid(), 'collection', '{"customerId":"CU-01","amount":45,"method":"cash"}');
  assert (select paid from public.invoice_balances b join public.invoices i on i.shop_id = b.shop_id and i.id = b.invoice_id where i.code = 'IV-1') = 50;
  assert (select paid from public.invoice_balances b join public.invoices i on i.shop_id = b.shop_id and i.id = b.invoice_id where i.code = 'IV-2') = 5;
  perform public.post_ledger(shop, gen_random_uuid(), 'collection', '{"customerId":"CU-01","amount":30,"method":"cash"}');
  perform public.post_ledger(shop, gen_random_uuid(), 'settings', '{"name":"Updated","price":75}');
  ledger := public.read_ledger(shop);
  assert jsonb_array_length(ledger->'trips') = 1;
  assert jsonb_array_length(ledger->'ships') = 2;
  assert jsonb_array_length(ledger->'invoices') = 2;
  assert jsonb_array_length(ledger->'receipts') = 3;
  assert jsonb_array_length(ledger->'audit') = 12;
  assert ledger->'customers'->0->'credit' = '10'::jsonb;
  assert (select due from public.shipment_balances b join public.shipments s on (s.shop_id, s.id) = (b.shop_id, b.shipment_id) where s.code = 'SH-200101-C01-F01') = 17;
  assert public.read_ledger(other) is null;
  begin
    perform public.post_ledger(other, gen_random_uuid(), 'settings', '{"name":"Forbidden","price":75}');
    raise exception 'Cross-shop write was accepted';
  exception when insufficient_privilege then null; end;
end;
$$;

reset role;
do $$
declare
  source constant uuid := '20000000-0000-0000-0000-000000000011';
  target constant uuid := '20000000-0000-0000-0000-000000000012';
  backup jsonb := public.read_ledger(source);
  dry_run jsonb;
  result jsonb;
begin
  dry_run := sok_private.import_v12(target, backup);
  assert dry_run->'reconciled' = 'true'::jsonb, dry_run::text;
  assert dry_run->'applied' = 'false'::jsonb;
  assert jsonb_array_length(public.read_ledger(target)->'invoices') = 0;

  result := sok_private.import_v12(target, jsonb_set(backup, '{invoices,0,paid}', '1'), true);
  assert result->'reconciled' = 'false'::jsonb and result->'applied' = 'false'::jsonb;
  assert jsonb_array_length(public.read_ledger(target)->'invoices') = 0;

  result := sok_private.import_v12(target, backup, true);
  assert result->'applied' = 'true'::jsonb, result::text;
  assert public.read_ledger(target)->'customers' = backup->'customers';
  assert public.read_ledger(target)->'invoices' = backup->'invoices';
  assert public.read_ledger(target)->'settlements' = backup->'settlements';
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '20000000-0000-0000-0000-000000000002';
do $$
begin
  assert public.read_ledger('20000000-0000-0000-0000-000000000011') is null;
  assert public.read_ledger('20000000-0000-0000-0000-000000000012') is not null;
  assert not has_function_privilege('authenticated', 'sok_private.import_v12(uuid,jsonb,boolean)', 'execute');
  assert not has_function_privilege('anon', 'public.post_ledger(uuid,uuid,text,jsonb)', 'execute');
end;
$$;
rollback;
