-- Sok V12. Scope both ends of each business relationship to the same shop.
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  default_price numeric(6,2) not null default 72 check (default_price between 0.01 and 9999.99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_members (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);
create index shop_members_user_idx on public.shop_members (user_id, shop_id);

-- Codes preserve searchable V12 identifiers such as C01 and IV-40.
create table public.carriers (
  shop_id uuid not null references public.shops(id),
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  name text not null check (btrim(name) <> ''),
  phone text check (btrim(phone) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  unique nulls not distinct (shop_id, name, phone)
);

create table public.farmers (
  shop_id uuid not null references public.shops(id),
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  name text not null check (btrim(name) <> ''),
  origin text check (btrim(origin) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  unique nulls not distinct (shop_id, name, origin)
);

create table public.customers (
  shop_id uuid not null references public.shops(id),
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  name text not null check (btrim(name) <> ''),
  phone text check (btrim(phone) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  unique nulls not distinct (shop_id, name, phone)
);

create table public.trips (
  shop_id uuid not null,
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  carrier_id uuid not null,
  arrival_date date not null,
  created_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  foreign key (shop_id, carrier_id) references public.carriers(shop_id, id)
);
create index trips_carrier_idx on public.trips (carrier_id, shop_id);
create index trips_arrival_idx on public.trips (shop_id, arrival_date desc);

create table public.shipments (
  shop_id uuid not null,
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  trip_id uuid not null,
  farmer_id uuid not null,
  received_bags integer not null check (received_bags between 1 and 99999),
  created_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  unique (shop_id, trip_id, farmer_id),
  foreign key (shop_id, trip_id) references public.trips(shop_id, id),
  foreign key (shop_id, farmer_id) references public.farmers(shop_id, id)
);
create index shipments_farmer_idx on public.shipments (farmer_id, shop_id);

create table public.invoices (
  shop_id uuid not null,
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  customer_id uuid not null,
  sold_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  foreign key (shop_id, customer_id) references public.customers(shop_id, id)
);
create index invoices_customer_idx on public.invoices (customer_id, shop_id, sold_at, id);
create index invoices_date_idx on public.invoices (shop_id, sold_at desc);

create table public.invoice_lines (
  shop_id uuid not null,
  invoice_id uuid not null,
  shipment_id uuid not null,
  bags integer not null check (bags between 1 and 99999),
  kg numeric(7,2) not null check (kg between 0.01 and 99999),
  price_per_kg numeric(6,2) not null check (price_per_kg between 0.01 and 9999.99),
  line_total numeric generated always as (round(kg * price_per_kg, 2)) stored,
  created_at timestamptz not null default now(),
  primary key (shop_id, invoice_id, shipment_id),
  foreign key (shop_id, invoice_id) references public.invoices(shop_id, id),
  foreign key (shop_id, shipment_id) references public.shipments(shop_id, id),
  check (line_total > 0)
);
create index invoice_lines_shipment_idx on public.invoice_lines (shipment_id, shop_id);

create table public.receipts (
  shop_id uuid not null,
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  customer_id uuid not null,
  received_at timestamptz not null default now(),
  amount numeric(16,2) not null check (amount > 0 and amount <> 'NaN'),
  method text not null check (method in ('cash', 'bank_transfer', 'cheque')),
  note text,
  created_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  foreign key (shop_id, customer_id) references public.customers(shop_id, id)
);
create index receipts_customer_idx on public.receipts (customer_id, shop_id, received_at);
create index receipts_date_idx on public.receipts (shop_id, received_at desc);

-- A receipt can pay several invoices. Its unallocated remainder is credit.
create table public.receipt_allocations (
  shop_id uuid not null,
  receipt_id uuid not null,
  invoice_id uuid not null,
  amount numeric(16,2) not null check (amount > 0 and amount <> 'NaN'),
  created_at timestamptz not null default now(),
  primary key (shop_id, receipt_id, invoice_id),
  foreign key (shop_id, receipt_id) references public.receipts(shop_id, id),
  foreign key (shop_id, invoice_id) references public.invoices(shop_id, id)
);
create index allocations_invoice_idx on public.receipt_allocations (invoice_id, shop_id);

create table public.settlements (
  shop_id uuid not null,
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  shipment_id uuid not null,
  settled_at timestamptz not null default now(),
  kind text not null check (kind in ('claim', 'handoff')),
  amount numeric(16,2) not null check (amount > 0 and amount <> 'NaN'),
  note text,
  created_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code),
  foreign key (shop_id, shipment_id) references public.shipments(shop_id, id),
  check (kind <> 'claim' or nullif(btrim(note), '') is not null)
);
create index settlements_shipment_idx on public.settlements (shipment_id, shop_id);
create index settlements_date_idx on public.settlements (shop_id, settled_at desc);

-- Application activity history, including free-form references from V12 backups.
create table public.audit_events (
  shop_id uuid not null references public.shops(id),
  id uuid not null default gen_random_uuid(),
  code text not null check (btrim(code) <> ''),
  actor_id uuid references auth.users(id) on delete set null,
  occurred_at timestamptz not null default now(),
  action text not null check (btrim(action) <> ''),
  reference_code text not null,
  detail text not null,
  created_at timestamptz not null default now(),
  primary key (shop_id, id),
  unique (shop_id, code)
);
create index audit_events_actor_idx on public.audit_events (actor_id);
create index audit_events_date_idx on public.audit_events (shop_id, occurred_at desc);

-- Aggregate each side separately so two payments never multiply sale lines.
create view public.invoice_balances with (security_invoker = true) as
select i.shop_id, i.id as invoice_id, i.customer_id, i.sold_at,
       coalesce(l.total, 0) as total, coalesce(a.paid, 0) as paid,
       coalesce(l.total, 0) - coalesce(a.paid, 0) as debt
from public.invoices i
left join (
  select shop_id, invoice_id, sum(line_total) as total
  from public.invoice_lines group by shop_id, invoice_id
) l on (l.shop_id, l.invoice_id) = (i.shop_id, i.id)
left join (
  select shop_id, invoice_id, sum(amount) as paid
  from public.receipt_allocations group by shop_id, invoice_id
) a on (a.shop_id, a.invoice_id) = (i.shop_id, i.id);

create view public.customer_balances with (security_invoker = true) as
select c.shop_id, c.id as customer_id, coalesce(i.debt, 0) as debt,
       coalesce(r.received, 0) - coalesce(i.paid, 0) as credit
from public.customers c
left join (
  select shop_id, customer_id, sum(debt) as debt, sum(paid) as paid
  from public.invoice_balances group by shop_id, customer_id
) i on (i.shop_id, i.customer_id) = (c.shop_id, c.id)
left join (
  select shop_id, customer_id, sum(amount) as received
  from public.receipts group by shop_id, customer_id
) r on (r.shop_id, r.customer_id) = (c.shop_id, c.id);

create view public.shipment_balances with (security_invoker = true) as
select b.*, case when bags_left > 0 then 'active'
                 when due > 0 then 'ready' else 'settled' end as status
from (
  select s.shop_id, s.id as shipment_id, t.carrier_id, t.arrival_date,
         coalesce(l.sold_bags, 0) as sold_bags,
         s.received_bags - coalesce(l.sold_bags, 0) as bags_left,
         coalesce(l.gross, 0) as gross, coalesce(p.handoffs, 0) as handoffs,
         coalesce(p.claims, 0) as claims,
         greatest(0, coalesce(l.gross, 0) - coalesce(p.handoffs, 0) - coalesce(p.claims, 0)) as due
  from public.shipments s
  join public.trips t on (t.shop_id, t.id) = (s.shop_id, s.trip_id)
  left join (
    select shop_id, shipment_id, sum(bags) as sold_bags, sum(line_total) as gross
    from public.invoice_lines group by shop_id, shipment_id
  ) l on (l.shop_id, l.shipment_id) = (s.shop_id, s.id)
  left join (
    select shop_id, shipment_id, sum(amount) filter (where kind = 'handoff') as handoffs,
           sum(amount) filter (where kind = 'claim') as claims
    from public.settlements group by shop_id, shipment_id
  ) p on (p.shop_id, p.shipment_id) = (s.shop_id, s.id)
) b;

-- Trusted inserts only. Serialize competing posts on their parent rows at READ COMMITTED.
create schema sok_private;
revoke all on schema sok_private from public, anon, authenticated;

create function sok_private.check_shipment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  balance public.shipment_balances%rowtype;
begin
  perform 1 from public.shipments
    where shop_id = new.shop_id and id = new.shipment_id for no key update;
  if not found then
    raise foreign_key_violation using message = 'Unknown shipment in this shop';
  end if;
  select * into strict balance from public.shipment_balances
    where shop_id = new.shop_id and shipment_id = new.shipment_id;

  if tg_table_name = 'invoice_lines' then
    if new.bags > balance.bags_left then
      raise check_violation using message = 'Sale exceeds available bags';
    end if;
  elsif new.kind = 'handoff' and (balance.bags_left > 0 or new.amount > balance.due) then
    raise check_violation using message = 'Handoff requires sold-out stock and sufficient balance';
  end if;
  return new;
end;
$$;

create trigger check_sale before insert on public.invoice_lines
  for each row execute function sok_private.check_shipment();
create trigger check_settlement before insert on public.settlements
  for each row execute function sok_private.check_shipment();

create function sok_private.check_allocation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  payment public.receipts%rowtype;
  buyer uuid;
  available numeric;
begin
  select * into payment from public.receipts
    where shop_id = new.shop_id and id = new.receipt_id for no key update;
  select customer_id into buyer from public.invoices
    where shop_id = new.shop_id and id = new.invoice_id for no key update;
  if payment.id is null or buyer is null then
    raise foreign_key_violation using message = 'Unknown receipt or invoice in this shop';
  end if;
  if payment.customer_id <> buyer then
    raise check_violation using message = 'Receipt and invoice customers differ';
  end if;
  select payment.amount - coalesce(sum(amount), 0) into available
    from public.receipt_allocations where shop_id = new.shop_id and receipt_id = new.receipt_id;
  if new.amount > available or new.amount > (
    select debt from public.invoice_balances
    where shop_id = new.shop_id and invoice_id = new.invoice_id
  ) then
    raise check_violation using message = 'Allocation exceeds receipt or invoice balance';
  end if;
  return new;
end;
$$;

create trigger check_payment before insert on public.receipt_allocations
  for each row execute function sok_private.check_allocation();

create function sok_private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on all functions in schema sok_private from public, anon, authenticated;

-- Enable only member reads through the browser. No self-enrolment.
alter table public.shop_members enable row level security;
create policy own_memberships on public.shop_members for select to authenticated
  using (user_id = (select auth.uid()));

alter table public.shops enable row level security;
create policy member_shops on public.shops for select to authenticated
  using (id in (select shop_id from public.shop_members));

do $$
declare
  relation_name text;
begin
  foreach relation_name in array array[
    'carriers', 'farmers', 'customers', 'trips', 'shipments', 'invoices',
    'invoice_lines', 'receipts', 'receipt_allocations', 'settlements', 'audit_events'
  ] loop
    execute format('alter table public.%I enable row level security', relation_name);
    execute format('create policy member_read on public.%I for select to authenticated
      using (shop_id in (select shop_id from public.shop_members))', relation_name);
  end loop;

  foreach relation_name in array array['shops', 'carriers', 'farmers', 'customers'] loop
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function sok_private.touch_updated_at()', relation_name);
  end loop;
end;
$$;

-- Override any pre-existing Supabase default grants on these objects only.
revoke all on public.shops, public.shop_members, public.carriers, public.farmers,
  public.customers, public.trips, public.shipments, public.invoices, public.invoice_lines,
  public.receipts, public.receipt_allocations, public.settlements, public.audit_events,
  public.invoice_balances, public.customer_balances, public.shipment_balances
  from public, anon, authenticated, service_role;

grant select on public.shops, public.shop_members, public.carriers, public.farmers,
  public.customers, public.trips, public.shipments, public.invoices, public.invoice_lines,
  public.receipts, public.receipt_allocations, public.settlements, public.audit_events,
  public.invoice_balances, public.customer_balances, public.shipment_balances
  to authenticated, service_role;

grant insert on public.shops, public.shop_members, public.carriers, public.farmers,
  public.customers, public.trips, public.shipments, public.invoices, public.invoice_lines,
  public.receipts, public.receipt_allocations, public.settlements, public.audit_events
  to service_role;
grant delete on public.shop_members to service_role;
grant update (name, default_price) on public.shops to service_role;
grant update (name, phone) on public.carriers, public.customers to service_role;
grant update (name, origin) on public.farmers to service_role;
