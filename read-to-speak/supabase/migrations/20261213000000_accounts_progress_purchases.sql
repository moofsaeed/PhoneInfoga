-- Phase 2: accounts, synced progress and purchases (Supabase / Postgres).
-- Applied by `npx supabase start` / `supabase db push`, or paste it into the Supabase SQL editor. Running it again is safe.
-- Every table has row-level security: a learner sees only their own rows.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  level text not null default 'A2' check (level in ('A2','B1','B1+','B2','B2+','C1')),
  plan text not null default 'free' check (plan in ('free','level','series')),
  created_at timestamptz not null default now()
);

-- One row per learner per lesson.
-- `state` holds the same object the app keeps in localStorage:
-- LessonProgress in src/lib/progress/store.ts
--   { steps, currentStep, wordUses, shadowDone, quizAnswers, chat, updatedAt }
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users on delete cascade,
  lesson_id text not null,
  state jsonb not null default '{}'::jsonb,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Every AI correction from /api/correct, for the learner's history and for improving prompts.
create table if not exists public.speaking_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  lesson_id text not null,
  prompt_index int not null check (prompt_index between 0 and 2),
  answer text not null check (char_length(answer) <= 2000),
  feedback jsonb,
  score int check (score between 1 and 10),
  created_at timestamptz not null default now()
);

create index if not exists speaking_attempts_user_created_idx
  on public.speaking_attempts (user_id, created_at desc);

-- Purchases from payment webhooks (Moyasar, Tap, Stripe…).
-- Only the server writes here, with the service role key.
create table if not exists public.purchases (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  product text not null,            -- e.g. 'series', 'level-B1'
  amount_halalas int not null check (amount_halalas >= 0),
  provider text not null,
  provider_ref text unique not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.speaking_attempts enable row level security;
alter table public.purchases enable row level security;

-- Profiles: a learner reads their own row. They can change only their name and level.
-- `plan` is never writable from the browser. Only the server (service role) changes it
-- after a verified payment, so lesson access can be checked against it.
drop policy if exists "own profile" on public.profiles;
drop policy if exists "own profile read" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile read" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, level) on public.profiles to authenticated;

-- Progress: a learner reads and writes only their own rows.
drop policy if exists "own progress" on public.lesson_progress;
create policy "own progress" on public.lesson_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Speaking attempts: read and add your own; no edits or deletes from the browser.
drop policy if exists "own attempts read" on public.speaking_attempts;
drop policy if exists "own attempts insert" on public.speaking_attempts;
create policy "own attempts read" on public.speaking_attempts
  for select using (auth.uid() = user_id);
create policy "own attempts insert" on public.speaking_attempts
  for insert with check (auth.uid() = user_id);

-- Purchases: read your own. Writes come only from the server.
drop policy if exists "own purchases read" on public.purchases;
create policy "own purchases read" on public.purchases
  for select using (auth.uid() = user_id);

-- Create a profile row when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
