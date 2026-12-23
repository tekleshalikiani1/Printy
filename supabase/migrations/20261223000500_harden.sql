-- Security review 2026-12-23: compute_unit_price is SECURITY DEFINER and would let anyone price
-- hidden offers (pending companies, moderated listings). It is only needed inside place_order.
revoke execute on function public.compute_unit_price(uuid, jsonb, int) from public, anon, authenticated;
