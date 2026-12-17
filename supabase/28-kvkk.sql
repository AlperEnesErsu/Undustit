-- Undustit · migration 28: personal data (KVKK). Run after 27-eposta-tercih.sql. Safe to run again.
--
-- 1. Prices and scores are read as totals only. Until now anyone could read every row of demands and ratings with its
--    member id through the API. Now a person reads their own rows, an admin all of them; the views idea_cards and
--    idea_summary get their totals from idea_totals(), and a case's company gets the prices without who gave them
--    from case_prices().
-- 2. delete_my_account(): a person deletes their account and what hangs on it, from "Benim".
-- 3. purge_old_data(): what has passed its storage period goes, once a night (pg_cron).
--
-- Run it only together with the site that knows it (assets/veri.js asks case_prices() for the company panel).

-- ---------------------------------------------------------------- 1. totals, not rows
drop policy if exists demands_read on public.demands;
create policy demands_read on public.demands for select using (member_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists ratings_read on public.ratings;
create policy ratings_read on public.ratings for select using (member_id = (select auth.uid()) or (select public.is_admin()));

-- the totals of one idea; a hidden idea's only for its writer and admins
create or replace function public.idea_totals(p_idea_id uuid)
returns table (buyers bigint, avg_price numeric, raters bigint, score_d numeric, score_m numeric, score_u numeric)
language sql stable security definer set search_path = public as $$
  select d.buyers, d.avg_price, r.raters, r.d, r.m, r.u
  from (select count(*) as buyers, coalesce(round(avg(price), 2), 0) as avg_price from public.demands where idea_id = p_idea_id) d,
    (select count(distinct member_id) as raters,
       coalesce(round(avg(score) filter (where criterion = 'd'), 2), 0) as d,
       coalesce(round(avg(score) filter (where criterion = 'm'), 2), 0) as m,
       coalesce(round(avg(score) filter (where criterion = 'u'), 2), 0) as u
     from public.ratings where idea_id = p_idea_id) r
  where exists (select 1 from public.ideas i where i.id = p_idea_id and (not i.hidden or i.owner_id = auth.uid() or public.is_admin()))
$$;
revoke all on function public.idea_totals(uuid) from public;
grant execute on function public.idea_totals(uuid) to anon, authenticated;

create or replace view public.idea_cards with (security_invoker = true) as
  select i.id, i.owner_id, i.case_id, i.title, i.category, i.problem, i.solution, i.features, i.display_name, i.created_at,
    coalesce(t.buyers, 0) as buyers, coalesce(t.avg_price, 0) as avg_price,
    coalesce(t.raters, 0) as raters, coalesce(t.score_d, 0) as score_d, coalesce(t.score_m, 0) as score_m, coalesce(t.score_u, 0) as score_u,
    coalesce(c.n, 0) as comments
  from public.ideas i
  left join lateral public.idea_totals(i.id) t on true
  left join lateral (select count(*) as n from public.comments where idea_id = i.id) c on true
  where not i.hidden;
create or replace view public.idea_summary with (security_invoker = true) as
  select i.id as idea_id, i.case_id, coalesce(t.buyers, 0) as buyers, coalesce(t.avg_price, 0) as avg_price,
    (select count(*) from public.comments c where c.idea_id = i.id) as comments
  from public.ideas i left join lateral public.idea_totals(i.id) t on true;

-- the price spread in the company panel: prices per idea, never whose
create or replace function public.case_prices(p_case_id text) returns table (idea_id uuid, price integer)
language sql stable security definer set search_path = public as $$
  select d.idea_id, d.price from public.demands d join public.ideas i on i.id = d.idea_id
  where i.case_id = p_case_id and not i.hidden and (public.is_admin() or public.is_case_company(p_case_id))
  order by d.price
$$;
revoke all on function public.case_prices(text) from public, anon;
grant execute on function public.case_prices(text) to authenticated;

-- ---------------------------------------------------------------- 2. deleting an account
-- Everything that points at auth.users with "on delete cascade" goes with it: profile, ideas (with the demands, scores
-- and comments on them), the person's own demands, scores, comments, notices, reports and e-mail preferences. What
-- would only lose its sender is deleted here by hand. An application that became a case stays: it is the record of an
-- agreement with a company. An admin account, and the writer of an idea that won, are told to write to us instead.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); adres text; tarayici text[];
begin
  if me is null then raise exception 'Giriş gerekli' using errcode = '42501'; end if;
  if public.is_admin() then raise exception 'Yönetici hesabı buradan silinemez.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.cases c join public.ideas i on i.id = c.winner_idea_id where i.owner_id = me) then
    raise exception 'Kazanan bir fikrin var; hesabını silmek için bize yaz.' using errcode = 'P0001';
  end if;
  select lower(email) into adres from auth.users where id = me;
  select array_agg(distinct device) into tarayici from public.device_marks where member_id = me;
  delete from public.contact_messages where sender_id = me;
  delete from public.product_requests where sender_id = me;
  delete from public.case_applications where sender_id = me and case_id is null;
  delete from public.error_logs where member_id = me;
  if adres is not null then delete from public.case_companies where email = adres; end if;
  -- a browser's visits, unless another account used that browser too
  delete from public.site_events e where e.device = any (tarayici)
    and not exists (select 1 from public.device_marks m where m.device = e.device and m.member_id is distinct from me);
  delete from public.source_visits v where v.device = any (tarayici)
    and not exists (select 1 from public.device_marks m where m.device = v.device and m.member_id is distinct from me);
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 27's trigger function had no fixed search_path (Supabase security advisor)
alter function public.email_prefs_touch() set search_path = '';

-- ---------------------------------------------------------------- 3. storage periods
-- The same periods as in kvkk/index.html, section 6: change both together.
create or replace function public.purge_old_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.site_events where at < now() - interval '180 days';
  delete from public.error_logs where created_at < now() - interval '90 days';
  delete from public.source_visits where created_at < now() - interval '1 year';
  delete from public.notify_requests where sent_at < now() - interval '6 months';
  delete from public.contact_messages where created_at < now() - interval '2 years';
  delete from public.product_requests where created_at < now() - interval '2 years';
  delete from public.case_applications where case_id is null and created_at < now() - interval '2 years';
end $$;
revoke all on function public.purge_old_data() from public, anon, authenticated;

-- every night at 03:20 UTC; a plain Postgres (tests) has no pg_cron and goes on without it
do $$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron yok: purge_old_data() elle çalıştırılmalı'; return;
  end if;
  create extension if not exists pg_cron;
  perform cron.schedule('undustit-saklama', '20 3 * * *', 'select public.purge_old_data()');
end $$;
