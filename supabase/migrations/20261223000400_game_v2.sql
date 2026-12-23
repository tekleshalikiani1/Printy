-- Game v2 (GAME_PLAN.md): 100 points per completed level, max 700; players can reset their progress.
alter table public.game_sessions drop constraint if exists game_sessions_total_score_check;
alter table public.game_sessions add constraint game_sessions_total_score_check check (total_score between 0 and 700);

create policy game_progress_delete_own on public.game_progress for delete using (user_id = auth.uid());
