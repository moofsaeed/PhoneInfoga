-- Manual sale: open a level (or the whole series) for a learner who paid you directly
-- (bank transfer, STC Pay…). Paste into the Supabase SQL Editor, change the email and the
-- product on the line marked «غيّر هنا», then press Run. The result row says what happened.
--
-- The learner must have signed in to the site once, so their account exists.
-- Products: level-A2, level-B1, level-B1+, level-B2, level-B2+, level-C1, series
-- Running it twice for the same learner and product changes nothing the second time.

with input as (
  select lower(trim('learner@example.com')) as email, 'level-A2' as product  -- غيّر هنا
),
learner as (
  select u.id, i.product
  from auth.users u
  join input i on lower(u.email) = i.email
  where i.product in ('level-A2','level-B1','level-B1+','level-B2','level-B2+','level-C1','series')
),
new_purchase as (
  insert into public.purchases (user_id, product, amount_halalas, provider, provider_ref)
  select id, product, case when product = 'series' then 59900 else 14900 end, 'manual', 'manual-' || gen_random_uuid()
  from learner l
  where not exists (select 1 from public.purchases p where p.user_id = l.id and p.product = l.product)
  returning product
),
plan as (
  insert into public.profiles (id, plan)
  select id, case when product = 'series' then 'series' else 'level' end from learner
  on conflict (id) do update
    set plan = case when public.profiles.plan = 'series' or excluded.plan = 'series' then 'series' else 'level' end
  returning plan
)
select case
  when (select product from input) not in ('level-A2','level-B1','level-B1+','level-B2','level-B2+','level-C1','series')
    then '❌ اسم المنتج غير صحيح. اكتبه مثل level-B1 أو series'
  when not exists (select 1 from learner)
    then '❌ لا يوجد حساب بهذا البريد. اطلب من المتعلّم أن يسجّل الدخول في الموقع مرة واحدة أولًا'
  when not exists (select 1 from new_purchase)
    then '✅ هذا المنتج مفتوح له من قبل، لم يتغيّر شيء'
  else '✅ تم: فُتح ' || (select product from input) || ' لهذا المتعلّم'
end as result,
(select plan from plan) as plan;
