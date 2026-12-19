-- Two beginner levels before A2: Pre-A1 (تمهيدي) and A1 (مبتدئ).
-- Widen the checks that list the levels; nothing else changes.

alter table public.profiles drop constraint if exists profiles_level_check;
alter table public.profiles add constraint profiles_level_check
  check (level in ('Pre-A1','A1','A2','B1','B1+','B2','B2+','C1'));

alter table public.lessons drop constraint if exists lessons_level_check;
alter table public.lessons add constraint lessons_level_check
  check (level in ('Pre-A1','A1','A2','B1','B1+','B2','B2+','C1'));

alter table public.checkouts drop constraint if exists checkouts_product_check;
alter table public.checkouts add constraint checkouts_product_check
  check (product = 'series' or product in (
    'level-Pre-A1','level-A1','level-A2','level-B1','level-B1+','level-B2','level-B2+','level-C1'
  ));
