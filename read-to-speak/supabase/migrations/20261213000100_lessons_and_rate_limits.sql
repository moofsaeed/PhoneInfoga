-- Admin-created lessons and a shared rate limiter.
-- Both tables are server-only: row-level security is on and there are no policies,
-- so the browser (anon / authenticated roles) cannot read or write them.
-- The Next.js server reaches them with the service role key.

-- Lessons written or generated in /admin. `data` is the full lesson object, validated with
-- LessonSchema (src/lib/lesson-schema.ts) before every save. Published rows are merged with
-- the JSON files in content/lessons/ by src/lib/lessons.ts; a row with the same id as a file
-- replaces that file's lesson.
create table if not exists public.lessons (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 80),
  level text not null check (level in ('A2','B1','B1+','B2','B2+','C1')),
  book int not null check (book in (1, 2)),
  lesson_order int not null check (lesson_order between 1 and 99),
  data jsonb not null,
  status text not null default 'draft' check (status in ('draft','published')),
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists lessons_status_idx on public.lessons (status);

alter table public.lessons enable row level security;
revoke all on public.lessons from anon, authenticated;

-- Fixed-window request counters, shared by every server instance.
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Counts one request for `p_key` in the current window and says whether it is allowed.
-- `retry_after` is the number of seconds until the window resets (0 when allowed).
create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns table (allowed boolean, retry_after int)
language plpgsql security definer set search_path = public as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c int;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, w, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into c;

  -- Occasional cleanup of old windows keeps the table small without a scheduler.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return query select
    c <= p_limit,
    case when c <= p_limit then 0
         else greatest(1, ceil(extract(epoch from (w + make_interval(secs => p_window_seconds) - now())))::int)
    end;
end $$;

revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;
