-- Membership helper functions are only needed by RLS policies evaluated as
-- the `authenticated` role. Revoke public/anon execute so they can't be
-- probed via /rest/v1/rpc/... by unauthenticated callers.

revoke execute on function public.is_household_member(uuid) from public, anon;
revoke execute on function public.is_household_admin(uuid) from public, anon;
grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.is_household_admin(uuid) to authenticated;
