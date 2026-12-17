-- Payments: one row per checkout started on /pricing (Moyasar invoice).
-- Only the server writes here, with the service role key. A paid checkout becomes a
-- purchases row (provider_ref = the provider's payment id, unique, so a repeated webhook
-- is a no-op). Running this file again is safe.

create table if not exists public.checkouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  product text not null check (product = 'series' or product in ('level-A2','level-B1','level-B1+','level-B2','level-B2+','level-C1')),
  amount_halalas int not null check (amount_halalas > 0),
  currency text not null default 'SAR',
  provider text not null default 'moyasar',
  provider_invoice_id text unique,
  provider_ref text,
  status text not null default 'initiated' check (status in ('initiated', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists checkouts_user_idx on public.checkouts (user_id, created_at desc);

alter table public.checkouts enable row level security;

-- A learner reads their own checkouts. No writes from the browser.
drop policy if exists "own checkouts read" on public.checkouts;
create policy "own checkouts read" on public.checkouts
  for select using (auth.uid() = user_id);
revoke insert, update, delete on public.checkouts from anon, authenticated;
grant select on public.checkouts to authenticated;

-- Purchases and profiles.plan stay server-only (first migration). Make sure of it here too.
revoke insert, update, delete on public.purchases from anon, authenticated;
grant select on public.purchases to authenticated;
