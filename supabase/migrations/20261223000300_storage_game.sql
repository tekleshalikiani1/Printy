-- Storage buckets + policies, and authenticated game persistence.

-- ---------------------------------------------------------------- storage
-- designs: private; objects live at "<user_id>/<uuid>.<ext>"; 50 MB; image/PDF only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('designs', 'designs', false, 52428800, array['image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf'])
on conflict (id) do nothing;

-- company-media: public logos, 5 MB, raster only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-media', 'company-media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy designs_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy designs_read on storage.objects for select to authenticated
  using (bucket_id = 'designs' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
    or exists (select 1 from public.designs d
               join public.order_items oi on oi.design_id = d.id
               join public.orders o on o.id = oi.order_id
               where d.storage_path = name and public.is_company_member(o.company_id))));
create policy designs_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);

create policy company_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'company-media' and (storage.foldername(name))[1] = public.my_company_id()::text);

-- ---------------------------------------------------------------- game
-- Guests keep progress in localStorage; signed-in players persist here (owner-only).
create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  total_score int not null default 0 check (total_score between 0 and 21)
);

create table public.game_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  level smallint not null check (level between 1 and 7),
  stars smallint not null check (stars between 0 and 3),
  best_score int not null check (best_score between 0 and 100),
  attempts int not null default 1 check (attempts >= 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, level)
);

alter table public.game_sessions enable row level security;
alter table public.game_progress enable row level security;

create policy game_sessions_owner on public.game_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy game_progress_select on public.game_progress for select using (user_id = auth.uid());

-- Keeps the best result; clients cannot lower attempts or write other users' rows.
create function public.save_game_level(p_level int, p_stars int, p_score int)
returns public.game_progress language plpgsql security definer set search_path = public as $$
declare r game_progress;
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if p_level not between 1 and 7 or p_stars not between 0 and 3 or p_score not between 0 and 100 then
    raise exception 'invalid game result' using errcode = '22023';
  end if;
  insert into game_progress (user_id, level, stars, best_score)
  values (auth.uid(), p_level, p_stars, p_score)
  on conflict (user_id, level) do update set
    stars = greatest(game_progress.stars, excluded.stars),
    best_score = greatest(game_progress.best_score, excluded.best_score),
    attempts = game_progress.attempts + 1,
    updated_at = now()
  returning * into r;
  return r;
end $$;

revoke execute on function public.save_game_level(int, int, int) from public, anon;
grant execute on function public.save_game_level(int, int, int) to authenticated;
