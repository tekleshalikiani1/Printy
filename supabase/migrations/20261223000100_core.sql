-- Printy core schema: identities, companies, catalog, offers, designs, carts.
-- Security model: RLS on every table; role checks in SECURITY DEFINER helpers (DATABASE.md §4).

-- gen_random_uuid() is built into Postgres 13+; no extension needed.

create type public.user_role as enum ('customer', 'company', 'admin');
create type public.company_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.delivery_method as enum ('pickup', 'company_delivery', 'courier');

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'customer',
  display_name text not null default '' check (length(display_name) <= 120),
  phone text check (phone is null or length(phone) <= 32),
  locale text not null default 'ka' check (locale in ('ka', 'en')),
  account_type text not null default 'personal' check (account_type in ('personal', 'business')),
  business_name text check (business_name is null or length(business_name) <= 200),
  business_tax_id text check (business_tax_id is null or length(business_tax_id) <= 32),
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- platform settings / audit
create table public.platform_settings (
  id boolean primary key default true check (id),
  default_commission_rate numeric(5, 4) not null default 0.15 check (default_commission_rate between 0.15 and 0.18),
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
insert into public.platform_settings default values;

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- helpers
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not is_blocked)
$$;

-- ---------------------------------------------------------------- companies
create table public.printing_companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null, -- null only for seeded demo companies
  name text not null check (length(name) between 2 and 120),
  name_en text,
  city text not null check (length(city) between 2 and 80),
  description text check (description is null or length(description) <= 2000),
  contact_phone text check (contact_phone is null or length(contact_phone) <= 32),
  categories text[] not null default '{}',
  status public.company_status not null default 'pending',
  status_reason text,
  commission_rate_override numeric(5, 4) check (commission_rate_override is null or commission_rate_override between 0.15 and 0.18),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index printing_companies_owner_once on public.printing_companies (owner_id) where owner_id is not null;

create function public.is_company_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from printing_companies where id = cid and owner_id = auth.uid())
$$;

create function public.my_company_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from printing_companies where owner_id = auth.uid()
$$;

-- ---------------------------------------------------------------- catalog
create table public.product_categories (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name_ka text not null,
  name_en text not null,
  blurb_ka text not null default '',
  blurb_en text not null default '',
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table public.products (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  category_id text not null references public.product_categories (id),
  name_ka text not null,
  name_en text not null,
  description_ka text not null default '',
  description_en text not null default '',
  -- [{id, label:{ka,en}, values:[{id, label:{ka,en}, factor, printMm?}]}]
  options jsonb not null default '[]' check (jsonb_typeof(options) = 'array'),
  min_dpi int not null default 150 check (min_dpi between 72 and 1200),
  formats text not null default 'PDF, PNG, JPG',
  min_qty int not null default 1 check (min_qty between 1 and 10000),
  art text not null default 'poster',
  is_active boolean not null default true
);

create table public.printing_offers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.printing_companies (id) on delete cascade,
  product_slug text not null references public.products (slug),
  base_unit bigint not null check (base_unit between 1 and 100000000), -- tetri
  production_days int not null check (production_days between 1 and 60),
  delivery public.delivery_method[] not null check (cardinality(delivery) > 0),
  delivery_fee bigint not null default 0 check (delivery_fee between 0 and 1000000),
  -- [{minQty, discountBps}]
  tiers jsonb not null default '[]' check (jsonb_typeof(tiers) = 'array'),
  is_active boolean not null default true,
  moderated_off boolean not null default false, -- set by admin; company cannot override
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, product_slug)
);

create function public.valid_tiers(t jsonb) returns boolean
language sql immutable as $$
  select coalesce(bool_and(
    (e ->> 'minQty') ~ '^[0-9]+$' and (e ->> 'minQty')::int between 2 and 10000
    and (e ->> 'discountBps') ~ '^[0-9]+$' and (e ->> 'discountBps')::int between 0 and 5000
  ), true)
  from jsonb_array_elements(t) e
$$;
alter table public.printing_offers add constraint tiers_valid check (public.valid_tiers(tiers));

-- ---------------------------------------------------------------- designs
create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (length(file_name) <= 255),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf')),
  size_bytes bigint not null check (size_bytes between 1 and 52428800),
  width_px int check (width_px is null or width_px > 0),
  height_px int check (height_px is null or height_px > 0),
  source text not null default 'upload' check (source in ('upload', 'ai_demo', 'ai')),
  created_at timestamptz not null default now(),
  -- uploads live under the owner's folder (storage policy mirrors this)
  check (storage_path like user_id::text || '/%')
);

-- ---------------------------------------------------------------- carts
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  offer_id uuid not null references public.printing_offers (id) on delete cascade,
  options jsonb not null default '{}' check (jsonb_typeof(options) = 'object'),
  qty int not null check (qty between 1 and 10000),
  design_id uuid references public.designs (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- triggers
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger t_companies_touch before update on public.printing_companies for each row execute function public.touch_updated_at();
create trigger t_offers_touch before update on public.printing_offers for each row execute function public.touch_updated_at();

-- New auth user -> profile. Role is ALWAYS customer; signup metadata can never grant a role.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name, locale, account_type, business_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 120),
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'ka' end,
    case when new.raw_user_meta_data ->> 'account_type' = 'business' then 'business' else 'personal' end,
    left(new.raw_user_meta_data ->> 'business_name', 200)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Ordinary sessions (anon/authenticated) cannot change role or block flags; only admins can.
-- SECURITY DEFINER functions run as the owner and pass through (they do their own checks).
create function public.protect_profile() returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin()
     and (new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked) then
    raise exception 'not allowed to change role or block status' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger t_profiles_protect before update on public.profiles for each row execute function public.protect_profile();

create function public.protect_company() returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() and (
       new.status is distinct from old.status
    or new.commission_rate_override is distinct from old.commission_rate_override
    or new.owner_id is distinct from old.owner_id
    or new.is_demo is distinct from old.is_demo) then
    raise exception 'not allowed to change company status, owner or commission' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger t_companies_protect before update on public.printing_companies for each row execute function public.protect_company();

create function public.protect_offer() returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    if new.moderated_off is distinct from old.moderated_off or new.company_id is distinct from old.company_id then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger t_offers_protect before update on public.printing_offers for each row execute function public.protect_offer();

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.audit_log enable row level security;
alter table public.printing_companies enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.printing_offers enable row level security;
alter table public.designs enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy settings_select on public.platform_settings for select using (true);
-- updates only through set_commission()

create policy audit_select on public.audit_log for select using (public.is_admin());

-- Approved companies are public; members and admins see their own in any state.
create policy companies_select on public.printing_companies for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy companies_update on public.printing_companies for update
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
-- inserts only through register_company()

-- Category rows are not secret; the client hides inactive ones (admins need to see them to re-enable).
create policy categories_select on public.product_categories for select using (true);
create policy categories_admin on public.product_categories for all using (public.is_admin()) with check (public.is_admin());

create policy products_select on public.products for select using (is_active or public.is_admin());
create policy products_admin on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy offers_select on public.printing_offers for select using (
  (is_active and not moderated_off and exists (select 1 from public.printing_companies c where c.id = company_id and c.status = 'approved'))
  or public.is_company_member(company_id) or public.is_admin());
create policy offers_insert on public.printing_offers for insert with check (public.is_company_member(company_id));
create policy offers_update on public.printing_offers for update
  using (public.is_company_member(company_id) or public.is_admin())
  with check (public.is_company_member(company_id) or public.is_admin());
create policy offers_delete on public.printing_offers for delete using (public.is_company_member(company_id));

create policy designs_owner on public.designs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy designs_admin on public.designs for select using (public.is_admin());
-- company access to designs of its orders is added with the orders migration

create policy carts_owner on public.carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cart_items_owner on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
    and (design_id is null or exists (select 1 from public.designs d where d.id = design_id and d.user_id = auth.uid()))
  );

-- ---------------------------------------------------------------- role-changing RPCs
-- A signed-in user applies as a printing company. Status is forced to pending.
create function public.register_company(p_name text, p_city text, p_categories text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'admins cannot register a company' using errcode = '42501';
  end if;
  if cardinality(p_categories) = 0 or exists (select 1 from unnest(p_categories) c where c not in (select id from product_categories)) then
    raise exception 'invalid categories' using errcode = '22023';
  end if;
  insert into printing_companies (owner_id, name, city, categories, status)
  values (auth.uid(), trim(p_name), trim(p_city), p_categories, 'pending')
  returning id into cid;
  update profiles set role = 'company' where id = auth.uid();
  insert into audit_log (actor_id, action, entity_type, entity_id) values (auth.uid(), 'company.apply', 'company', cid::text);
  return cid;
end $$;

create function public.admin_set_company_status(p_company uuid, p_status public.company_status, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  update printing_companies set status = p_status, status_reason = p_reason where id = p_company;
  insert into audit_log (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'company.status', 'company', p_company::text, jsonb_build_object('status', p_status, 'reason', p_reason));
end $$;

create function public.set_commission(p_rate numeric, p_company uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if p_rate is not null and (p_rate < 0.15 or p_rate > 0.18) then raise exception 'rate out of range' using errcode = '22023'; end if;
  if p_company is null then
    update platform_settings set default_commission_rate = p_rate, updated_by = auth.uid(), updated_at = now();
  else
    update printing_companies set commission_rate_override = p_rate where id = p_company;
  end if;
  insert into audit_log (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'commission.set', case when p_company is null then 'platform' else 'company' end, coalesce(p_company::text, 'platform'), jsonb_build_object('rate', p_rate));
end $$;

-- Admin role can only be granted by an existing admin (first admin: see SETUP.md, SQL editor).
create function public.admin_set_role(p_user uuid, p_role public.user_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  update profiles set role = p_role where id = p_user;
  insert into audit_log (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'user.role', 'profile', p_user::text, jsonb_build_object('role', p_role));
end $$;

-- Functions are executable by PUBLIC by default; restrict these to signed-in users.
revoke execute on function public.register_company(text, text, text[]) from public, anon;
grant execute on function public.register_company(text, text, text[]) to authenticated;
revoke execute on function public.admin_set_company_status(uuid, public.company_status, text) from public, anon;
grant execute on function public.admin_set_company_status(uuid, public.company_status, text) to authenticated;
revoke execute on function public.set_commission(numeric, uuid) from public, anon;
grant execute on function public.set_commission(numeric, uuid) to authenticated;
revoke execute on function public.admin_set_role(uuid, public.user_role) from public, anon;
grant execute on function public.admin_set_role(uuid, public.user_role) to authenticated;
