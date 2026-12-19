-- Fixes for the Supabase database advisors (security and performance).

-- handle_new_user runs only as the auth.users trigger. A trigger does not need EXECUTE on its
-- function, so nobody should be able to call it directly through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Row-level security: wrap auth.uid() in a sub-select so Postgres evaluates it once per query,
-- not once per row (advisor lint auth_rls_initplan). Same rules as before.
alter policy "own profile read" on public.profiles
  using ((select auth.uid()) = id);
alter policy "own profile update" on public.profiles
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
alter policy "own progress" on public.lesson_progress
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "own attempts read" on public.speaking_attempts
  using ((select auth.uid()) = user_id);
alter policy "own attempts insert" on public.speaking_attempts
  with check ((select auth.uid()) = user_id);
alter policy "own purchases read" on public.purchases
  using ((select auth.uid()) = user_id);
alter policy "own checkouts read" on public.checkouts
  using ((select auth.uid()) = user_id);

-- Indexes for foreign keys the advisor found without one.
create index if not exists purchases_user_idx on public.purchases (user_id);
create index if not exists lessons_created_by_idx on public.lessons (created_by);
