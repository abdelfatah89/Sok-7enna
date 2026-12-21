begin;
set local plpgsql.check_asserts = on;

insert into auth.users(id, email) values
  ('50000000-0000-0000-0000-000000000001', 'owner@example.com'),
  ('50000000-0000-0000-0000-000000000002', 'requester@example.com'),
  ('50000000-0000-0000-0000-000000000003', 'invited@example.com'),
  ('50000000-0000-0000-0000-000000000004', 'other@example.com');

set local role authenticated;
do $$
declare
  owner_id constant uuid := '50000000-0000-0000-0000-000000000001';
  requester constant uuid := '50000000-0000-0000-0000-000000000002';
  invited constant uuid := '50000000-0000-0000-0000-000000000003';
  other constant uuid := '50000000-0000-0000-0000-000000000004';
  shop constant uuid := '50000000-0000-0000-0000-000000000011';
  other_shop constant uuid := '50000000-0000-0000-0000-000000000012';
  invite_code text;
  request_code text;
begin
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  assert public.shop_onboarding('create', shop, 'Shop') ->> 'shop_id' = shop::text;
  assert public.shop_onboarding('create', shop, 'Shop') ->> 'shop_id' = shop::text;
  assert (select is_owner from public.shop_members where shop_id = shop and user_id = owner_id);
  invite_code := public.shop_onboarding('generate', shop, 'invite') ->> 'code';
  request_code := public.shop_onboarding('generate', shop, 'request') ->> 'code';

  perform set_config('request.jwt.claim.sub', requester::text, true);
  assert public.shop_onboarding('use_code', p_value => request_code) ->> 'status' = 'pending';
  assert public.shop_onboarding('use_code', p_value => request_code) ->> 'status' = 'pending';
  assert public.read_ledger(shop) is null;
  assert public.shop_onboarding('my_requests') -> 0 ->> 'status' = 'pending';
  begin
    perform public.shop_onboarding('approve', shop, p_user => requester);
    raise exception 'A requester could approve themselves';
  exception when insufficient_privilege then null; end;
  begin
    perform public.shop_onboarding('create', shop, 'Copy');
    raise exception 'Existing shop was accessible by replaying a create';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  assert jsonb_array_length(public.shop_onboarding('review', shop)) = 1;
  perform public.shop_onboarding('approve', shop, p_user => requester);
  assert jsonb_array_length(public.shop_onboarding('review', shop)) = 0;
  perform set_config('request.jwt.claim.sub', requester::text, true);
  assert public.read_ledger(shop) is not null;
  assert public.shop_onboarding('my_requests') -> 0 ->> 'status' = 'approved';
  begin
    perform public.shop_onboarding('generate', shop, 'invite');
    raise exception 'A member could issue invitations';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claim.sub', invited::text, true);
  assert public.shop_onboarding('use_code', p_value => invite_code) ->> 'status' = 'joined';
  assert public.shop_onboarding('use_code', p_value => invite_code) ->> 'status' = 'joined';
  assert public.read_ledger(shop) is not null;

  perform set_config('request.jwt.claim.sub', other::text, true);
  begin
    perform public.shop_onboarding('use_code', p_value => invite_code);
    raise exception 'A one-use invitation was reused by another user';
  exception when check_violation then null; end;
  perform public.shop_onboarding('create', other_shop, 'Other shop');
  assert public.shop_onboarding('use_code', p_value => request_code) ->> 'status' = 'pending';

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform public.shop_onboarding('decline', shop, p_user => other);
  perform set_config('request.jwt.claim.sub', other::text, true);
  assert public.shop_onboarding('my_requests') -> 0 ->> 'status' = 'declined';
  assert public.read_ledger(shop) is null;
  assert public.read_ledger(other_shop) is not null;
  assert not has_function_privilege('anon', 'public.shop_onboarding(text,uuid,text,uuid)', 'execute');
end;
$$;
rollback;
