-- Orders, status machine, reviews, subscriptions. All writes go through SECURITY DEFINER
-- functions that validate the actor, prices and transitions; clients get SELECT only.

create type public.order_status as enum (
  'pending_payment', 'paid', 'in_production', 'ready', 'shipped', 'delivered',
  'completed', 'disputed', 'cancelled', 'refunded');

create sequence public.order_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  customer_id uuid not null references public.profiles (id),
  company_id uuid not null references public.printing_companies (id),
  status public.order_status not null default 'pending_payment',
  customer_name text not null check (length(customer_name) between 1 and 120),
  customer_phone text not null check (length(customer_phone) between 6 and 32),
  delivery_address text not null check (length(delivery_address) between 3 and 500),
  delivery_method public.delivery_method not null,
  item_subtotal bigint not null check (item_subtotal > 0),
  delivery_fee bigint not null default 0 check (delivery_fee >= 0),
  total bigint generated always as (item_subtotal + delivery_fee) stored,
  currency char(3) not null default 'GEL',
  commission_rate numeric(5, 4) not null check (commission_rate between 0.15 and 0.18),
  commission_amount bigint check (commission_amount is null or commission_amount >= 0),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  completed_at timestamptz
);
create index orders_customer on public.orders (customer_id, created_at desc);
create index orders_company on public.orders (company_id, status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  offer_id uuid references public.printing_offers (id) on delete set null,
  product_slug text not null references public.products (slug),
  options jsonb not null,
  qty int not null check (qty between 1 and 10000),
  unit_price bigint not null check (unit_price > 0),
  line_total bigint not null check (line_total = unit_price * qty),
  design_id uuid references public.designs (id) on delete set null
);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_id uuid,
  actor_role text not null check (actor_role in ('customer', 'company', 'admin', 'system')),
  note text check (note is null or length(note) <= 1000),
  created_at timestamptz not null default now()
);

-- Mirrors shared/orderStatus.ts (a test checks they match).
create table public.order_transitions (
  from_status public.order_status not null,
  to_status public.order_status not null,
  allowed_roles text[] not null,
  primary key (from_status, to_status)
);
insert into public.order_transitions values
  ('pending_payment', 'paid', '{system,admin}'),
  ('pending_payment', 'cancelled', '{customer,system,admin}'),
  ('paid', 'in_production', '{company}'),
  ('paid', 'refunded', '{company,customer,system,admin}'),
  ('in_production', 'ready', '{company}'),
  ('ready', 'shipped', '{company}'),
  ('shipped', 'delivered', '{company,customer}'),
  ('shipped', 'completed', '{customer,system}'),
  ('shipped', 'disputed', '{customer}'),
  ('delivered', 'completed', '{customer,system}'),
  ('delivered', 'disputed', '{customer}'),
  ('disputed', 'completed', '{admin}'),
  ('disputed', 'refunded', '{admin}');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id),
  company_id uuid not null references public.printing_companies (id),
  customer_id uuid not null references public.profiles (id),
  rating smallint not null check (rating between 1 and 5),
  body text check (body is null or length(body) <= 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan text not null default 'ai_premium' check (plan = 'ai_premium'),
  price bigint not null default 5000, -- 50 GEL in tetri
  status text not null check (status in ('active', 'past_due', 'cancelled', 'expired')),
  provider_subscription_id text unique,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.order_transitions enable row level security;
alter table public.reviews enable row level security;
alter table public.subscriptions enable row level security;

create function public.can_access_order(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from orders o where o.id = oid
      and (o.customer_id = auth.uid() or is_company_member(o.company_id) or is_admin()))
$$;

create policy orders_select on public.orders for select
  using (customer_id = auth.uid() or public.is_company_member(company_id) or public.is_admin());
create policy order_items_select on public.order_items for select using (public.can_access_order(order_id));
create policy history_select on public.order_status_history for select using (public.can_access_order(order_id));
create policy transitions_select on public.order_transitions for select using (true);

create policy reviews_select on public.reviews for select using (not is_hidden or customer_id = auth.uid() or public.is_admin());
create policy reviews_insert on public.reviews for insert with check (
  customer_id = auth.uid()
  and exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid() and o.status = 'completed' and o.company_id = reviews.company_id));
create policy reviews_admin on public.reviews for update using (public.is_admin()) with check (public.is_admin());

create policy subscriptions_select on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
-- subscription writes: service role only (payment webhook)

-- Printers can open the design files of orders assigned to them.
create policy designs_company on public.designs for select using (
  exists (select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
          where oi.design_id = designs.id and public.is_company_member(o.company_id)));

-- ---------------------------------------------------------------- pricing (mirrors shared/pricing.ts)
create function public.compute_unit_price(p_offer uuid, p_options jsonb, p_qty int)
returns bigint language plpgsql stable security definer set search_path = public as $$
declare
  o printing_offers;
  p products;
  g jsonb;
  v jsonb;
  price numeric;
  disc int;
begin
  select * into o from printing_offers where id = p_offer;
  if not found then raise exception 'offer not found' using errcode = '22023'; end if;
  select * into p from products where slug = o.product_slug;
  price := o.base_unit;
  for g in select * from jsonb_array_elements(p.options) loop
    select e into v from jsonb_array_elements(g -> 'values') e where e ->> 'id' = p_options ->> (g ->> 'id');
    if v is null then raise exception 'invalid option %', g ->> 'id' using errcode = '22023'; end if;
    price := price * (v ->> 'factor')::numeric;
  end loop;
  -- the tier with the highest minQty that applies, like bestTier()
  select coalesce((select (t ->> 'discountBps')::int from jsonb_array_elements(o.tiers) t
                   where (t ->> 'minQty')::int <= p_qty order by (t ->> 'minQty')::int desc limit 1), 0) into disc;
  return round(price * (10000 - disc) / 10000);
end $$;

-- ---------------------------------------------------------------- place_order
-- Turns the caller's cart into one order per company. Prices are computed here; the client
-- sends no prices. Orders start as pending_payment: payment is never assumed.
create function public.place_order(p_name text, p_phone text, p_address text, p_delivery jsonb)
returns setof uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_cart uuid;
  r record;
  v_order uuid;
  v_method delivery_method;
  v_fee bigint;
  v_rate numeric;
  v_unit bigint;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if length(trim(coalesce(p_name, ''))) = 0 or length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 9
     or length(trim(coalesce(p_address, ''))) < 3 then
    raise exception 'invalid contact details' using errcode = '22023';
  end if;
  select id into v_cart from carts where user_id = uid;
  if v_cart is null or not exists (select 1 from cart_items where cart_id = v_cart) then
    raise exception 'cart is empty' using errcode = '22023';
  end if;

  -- every line must be orderable right now
  if exists (
    select 1 from cart_items ci
    join printing_offers o on o.id = ci.offer_id
    join printing_companies c on c.id = o.company_id
    join products p on p.slug = o.product_slug
    where ci.cart_id = v_cart
      and (not o.is_active or o.moderated_off or c.status <> 'approved' or not p.is_active or ci.qty < p.min_qty)) then
    raise exception 'cart contains an item that is no longer available' using errcode = '22023';
  end if;

  for r in
    select o.company_id, min(o.id::text)::uuid as first_offer
    from cart_items ci join printing_offers o on o.id = ci.offer_id
    where ci.cart_id = v_cart group by o.company_id
  loop
    v_method := (p_delivery ->> r.company_id::text)::delivery_method;
    select case when v_method = 'pickup' then 0 else delivery_fee end into v_fee
    from printing_offers where id = r.first_offer and v_method = any (delivery);
    if v_fee is null then raise exception 'delivery method not offered' using errcode = '22023'; end if;
    select coalesce(c.commission_rate_override, s.default_commission_rate) into v_rate
    from printing_companies c, platform_settings s where c.id = r.company_id;

    insert into orders (number, customer_id, company_id, customer_name, customer_phone, delivery_address,
                        delivery_method, item_subtotal, delivery_fee, commission_rate)
    values ('PR-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('order_number_seq')::text, 5, '0'),
            uid, r.company_id, trim(p_name), trim(p_phone), trim(p_address), v_method, 1, v_fee, v_rate)
    returning id into v_order;

    insert into order_items (order_id, offer_id, product_slug, options, qty, unit_price, line_total, design_id)
    select v_order, o.id, o.product_slug, ci.options, ci.qty, u.unit, u.unit * ci.qty, ci.design_id
    from cart_items ci
    join printing_offers o on o.id = ci.offer_id
    cross join lateral (select compute_unit_price(o.id, ci.options, ci.qty) as unit) u
    where ci.cart_id = v_cart and o.company_id = r.company_id;

    update orders set item_subtotal = (select sum(line_total) from order_items where order_id = v_order) where id = v_order;
    insert into order_status_history (order_id, from_status, to_status, actor_id, actor_role)
    values (v_order, null, 'pending_payment', uid, 'customer');
    return next v_order;
  end loop;

  delete from cart_items where cart_id = v_cart;
end $$;

-- ---------------------------------------------------------------- transition_order
create function public.transition_order(p_order uuid, p_to public.order_status, p_note text default null)
returns public.orders language plpgsql security definer set search_path = public as $$
declare
  o orders;
  actor text;
  v_from order_status;
begin
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'order not found' using errcode = '22023'; end if;

  if auth.role() = 'service_role' then actor := 'system';
  elsif is_admin() then actor := 'admin';
  elsif is_company_member(o.company_id) then actor := 'company';
  elsif o.customer_id = auth.uid() then actor := 'customer';
  else raise exception 'not allowed' using errcode = '42501';
  end if;

  if not exists (select 1 from order_transitions t where t.from_status = o.status and t.to_status = p_to and actor = any (t.allowed_roles)) then
    raise exception 'transition % -> % not allowed for %', o.status, p_to, actor using errcode = '42501';
  end if;

  v_from := o.status;
  update orders set
    status = p_to,
    paid_at = case when p_to = 'paid' then now() else paid_at end,
    completed_at = case when p_to = 'completed' then now() else completed_at end,
    commission_amount = case
      when p_to = 'completed' then round(item_subtotal * commission_rate)
      when p_to in ('cancelled', 'refunded') then 0
      else commission_amount end
  where id = p_order returning * into o;

  insert into order_status_history (order_id, from_status, to_status, actor_id, actor_role, note)
  values (p_order, v_from, p_to, auth.uid(), actor, p_note);
  if actor = 'admin' then
    insert into audit_log (actor_id, action, entity_type, entity_id, details)
    values (auth.uid(), 'order.transition', 'order', p_order::text, jsonb_build_object('to', p_to, 'note', p_note));
  end if;
  return o;
end $$;

-- ---------------------------------------------------------------- reorder
create function public.reorder(p_order uuid) returns int
language plpgsql security definer set search_path = public as $$
declare v_cart uuid; n int;
begin
  if not exists (select 1 from orders where id = p_order and customer_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into carts (user_id) values (auth.uid()) on conflict (user_id) do update set updated_at = now() returning id into v_cart;
  insert into cart_items (cart_id, offer_id, options, qty, design_id)
  select v_cart, oi.offer_id, oi.options, oi.qty, oi.design_id
  from order_items oi
  join printing_offers o on o.id = oi.offer_id
  join printing_companies c on c.id = o.company_id
  where oi.order_id = p_order and o.is_active and not o.moderated_off and c.status = 'approved';
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.place_order(text, text, text, jsonb) from public, anon;
grant execute on function public.place_order(text, text, text, jsonb) to authenticated;
revoke execute on function public.transition_order(uuid, public.order_status, text) from public, anon;
grant execute on function public.transition_order(uuid, public.order_status, text) to authenticated, service_role;
revoke execute on function public.reorder(uuid) from public, anon;
grant execute on function public.reorder(uuid) to authenticated;
