-- V12 pages correlate records for reports, search and detail dialogs. Read a
-- consistent shop snapshot through invoker RLS, without REST row truncation.
create function public.read_ledger(p_shop uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'settings', jsonb_build_object('shopName', shop.name, 'defaultPrice', shop.default_price, 'theme', 'light'),
    'carriers', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', c.code, 'name', c.name, 'phone', c.phone)) order by c.code)
      from public.carriers c where c.shop_id = shop.id), '[]'),
    'farmers', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', f.code, 'name', f.name, 'origin', f.origin)) order by f.code)
      from public.farmers f where f.shop_id = shop.id), '[]'),
    'customers', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', c.code, 'name', c.name, 'phone', c.phone, 'credit', b.credit)) order by c.code)
      from public.customers c join public.customer_balances b on (b.shop_id, b.customer_id) = (c.shop_id, c.id)
      where c.shop_id = shop.id), '[]'),
    'ships', coalesce((select jsonb_agg(jsonb_build_object('id', s.code, 'date', t.arrival_date, 'tripId', t.code, 'carrierId', c.code,
      'farmerId', f.code, 'recv', s.received_bags, 'sold', b.sold_bags) order by t.arrival_date desc, s.created_at desc, s.code)
      from public.shipments s
      join public.trips t on (t.shop_id, t.id) = (s.shop_id, s.trip_id)
      join public.carriers c on (c.shop_id, c.id) = (t.shop_id, t.carrier_id)
      join public.farmers f on (f.shop_id, f.id) = (s.shop_id, s.farmer_id)
      join public.shipment_balances b on (b.shop_id, b.shipment_id) = (s.shop_id, s.id)
      where s.shop_id = shop.id), '[]'),
    'trips', coalesce((select jsonb_agg(jsonb_build_object('id', t.code, 'date', t.arrival_date, 'carrierId', c.code, 'shipIds',
      (select jsonb_agg(s.code order by s.code) from public.shipments s where (s.shop_id, s.trip_id) = (t.shop_id, t.id)))
      order by t.arrival_date desc, t.created_at desc, t.code)
      from public.trips t join public.carriers c on (c.shop_id, c.id) = (t.shop_id, t.carrier_id)
      where t.shop_id = shop.id), '[]'),
    'invoices', coalesce((select jsonb_agg(jsonb_build_object('id', i.code, 'customerId', c.code,
      'date', (i.sold_at at time zone 'Africa/Casablanca')::date, 'time', to_char(i.sold_at at time zone 'Africa/Casablanca', 'HH24:MI'),
      'paid', b.paid, 'lines', (select jsonb_agg(jsonb_build_object('shipId', s.code, 'kg', l.kg, 'bags', l.bags, 'price', l.price_per_kg) order by s.code)
        from public.invoice_lines l join public.shipments s on (s.shop_id, s.id) = (l.shop_id, l.shipment_id)
        where (l.shop_id, l.invoice_id) = (i.shop_id, i.id))) order by i.sold_at desc, i.code)
      from public.invoices i join public.customers c on (c.shop_id, c.id) = (i.shop_id, i.customer_id)
      join public.invoice_balances b on (b.shop_id, b.invoice_id) = (i.shop_id, i.id)
      where i.shop_id = shop.id), '[]'),
    'receipts', coalesce((select jsonb_agg(jsonb_build_object('id', r.code, 'customerId', c.code,
      'date', (r.received_at at time zone 'Africa/Casablanca')::date, 'time', to_char(r.received_at at time zone 'Africa/Casablanca', 'HH24:MI'),
      'amount', r.amount, 'note', coalesce(r.note, ''), 'method',
      case r.method when 'cash' then 'نقدي' when 'bank_transfer' then 'تحويل بنكي' else 'شيك' end) order by r.received_at desc, r.code)
      from public.receipts r join public.customers c on (c.shop_id, c.id) = (r.shop_id, r.customer_id)
      where r.shop_id = shop.id), '[]'),
    'settlements', coalesce((select jsonb_agg(jsonb_build_object('id', p.code, 'shipId', s.code, 'carrierId', c.code,
      'date', (p.settled_at at time zone 'Africa/Casablanca')::date, 'time', to_char(p.settled_at at time zone 'Africa/Casablanca', 'HH24:MI'),
      'amount', p.amount, 'note', coalesce(p.note, ''), 'type', p.kind) order by p.settled_at desc, p.code)
      from public.settlements p join public.shipments s on (s.shop_id, s.id) = (p.shop_id, p.shipment_id)
      join public.trips t on (t.shop_id, t.id) = (s.shop_id, s.trip_id)
      join public.carriers c on (c.shop_id, c.id) = (t.shop_id, t.carrier_id)
      where p.shop_id = shop.id), '[]'),
    'audit', coalesce((select jsonb_agg(jsonb_build_object('id', a.code,
      'date', (a.occurred_at at time zone 'Africa/Casablanca')::date, 'time', to_char(a.occurred_at at time zone 'Africa/Casablanca', 'HH24:MI'),
      'action', a.action, 'ref', a.reference_code, 'detail', a.detail) order by a.occurred_at desc, a.code)
      from public.audit_events a where a.shop_id = shop.id), '[]'),
    'counters', jsonb_build_object('tr', 1, 'iv', 1, 'rc', 1, 'st', 1, 'au', 1)
  ) from public.shops shop where shop.id = p_shop;
$$;
revoke all on function public.read_ledger(uuid) from public, anon, authenticated;
grant execute on function public.read_ledger(uuid) to authenticated;
