alter table public.shop_members add column is_owner boolean not null default false;

-- The sole member of an existing shop can manage its access. Multiple-member
-- shops need an explicit owner assignment by a database administrator.
update public.shop_members m set is_owner = true
where m.shop_id in (
  select shop_id from public.shop_members group by shop_id having count(*) = 1
);

create table sok_private.shop_access_codes (
  code uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  kind text not null check (kind in ('invite', 'request')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz
);
create index shop_access_codes_shop_idx on sok_private.shop_access_codes(shop_id);

create table sok_private.shop_join_requests (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  requested_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);
create index shop_join_requests_user_idx on sok_private.shop_join_requests(user_id);

revoke all on sok_private.shop_access_codes, sok_private.shop_join_requests from public, anon, authenticated;

create function sok_private.shop_onboarding(
  p_action text, p_shop uuid, p_value text, p_user uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  picked_code sok_private.shop_access_codes%rowtype;
  shop_name text;
  join_status text;
  new_code uuid;
  expiry timestamptz;
  result jsonb;
begin
  if actor is null then
    raise insufficient_privilege using message = 'Sign-in required';
  end if;

  if p_action = 'create' then
    shop_name := btrim(p_value);
    if shop_name is null or char_length(shop_name) not between 1 and 80 or p_shop is null then
      raise check_violation using message = 'Invalid shop name or ID';
    end if;
    insert into public.shops(id, name) values (p_shop, shop_name) on conflict (id) do nothing;
    if found then
      insert into public.shop_members(shop_id, user_id, is_owner) values (p_shop, actor, true);
    elsif not exists (select from public.shop_members where shop_id = p_shop and user_id = actor and is_owner) then
      raise insufficient_privilege using message = 'Shop ID is unavailable';
    end if;
    return jsonb_build_object('shop_id', p_shop);
  elsif p_action = 'use_code' then
    select * into picked_code from sok_private.shop_access_codes where code = btrim(p_value)::uuid for update;
    if not found or picked_code.expires_at <= now() then
      raise check_violation using message = 'Code expired or invalid';
    end if;
    if exists (select from public.shop_members where shop_id = picked_code.shop_id and user_id = actor) then
      return jsonb_build_object('shop_id', picked_code.shop_id, 'status', 'joined');
    end if;
    if picked_code.kind = 'invite' then
      if picked_code.used_at is not null then
        raise check_violation using message = 'Invitation already used';
      end if;
      update sok_private.shop_access_codes set used_at = now() where code = picked_code.code;
      insert into public.shop_members(shop_id, user_id) values (picked_code.shop_id, actor) on conflict do nothing;
      update sok_private.shop_join_requests set status = 'approved' where shop_id = picked_code.shop_id and user_id = actor;
      return jsonb_build_object('shop_id', picked_code.shop_id, 'status', 'joined');
    end if;
    insert into sok_private.shop_join_requests(shop_id, user_id)
      values (picked_code.shop_id, actor) on conflict do nothing;
    select status into join_status from sok_private.shop_join_requests where shop_id = picked_code.shop_id and user_id = actor;
    return jsonb_build_object('status', join_status);
  elsif p_action = 'my_requests' then
    select coalesce(jsonb_agg(jsonb_build_object('shop_name', s.name, 'status', r.status) order by r.requested_at desc), '[]')
      into result from sok_private.shop_join_requests r join public.shops s on s.id = r.shop_id where r.user_id = actor;
    return result;
  end if;

  perform 1 from public.shop_members where shop_id = p_shop and user_id = actor and is_owner for share;
  if not found then
    raise insufficient_privilege using message = 'Shop owner required';
  end if;

  if p_action = 'generate' then
    insert into sok_private.shop_access_codes(shop_id, kind) values (p_shop, p_value)
      returning code, expires_at into new_code, expiry;
    return jsonb_build_object('code', new_code, 'expires_at', expiry);
  elsif p_action = 'review' then
    select coalesce(jsonb_agg(jsonb_build_object('user_id', r.user_id, 'email', u.email) order by r.requested_at), '[]')
      into result from sok_private.shop_join_requests r join auth.users u on u.id = r.user_id
      where r.shop_id = p_shop and r.status = 'pending';
    return result;
  elsif p_action in ('approve', 'decline') then
    update sok_private.shop_join_requests set status = case when p_action = 'approve' then 'approved' else 'declined' end
      where shop_id = p_shop and user_id = p_user and status = 'pending';
    if found and p_action = 'approve' then
      insert into public.shop_members(shop_id, user_id) values (p_shop, p_user) on conflict do nothing;
    end if;
    return '{}'::jsonb;
  end if;
  raise check_violation using message = 'Invalid onboarding action';
end;
$$;

create function public.shop_onboarding(
  p_action text, p_shop uuid default null, p_value text default null, p_user uuid default null
) returns jsonb language sql security invoker set search_path = '' as $$
  select sok_private.shop_onboarding(p_action, p_shop, p_value, p_user);
$$;
revoke all on function sok_private.shop_onboarding(text, uuid, text, uuid) from public, anon, authenticated;
grant execute on function sok_private.shop_onboarding(text, uuid, text, uuid) to authenticated;
revoke all on function public.shop_onboarding(text, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.shop_onboarding(text, uuid, text, uuid) to authenticated;
