-- Checks for supabase/28-kvkk.sql (run by tests/sql/calistir.sh in its own database, after the real 19 to 27).
-- Users: A writes ideas, B and C say "alırdım" and score, D is an admin, F is the case's company, K won a case.
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'), ('00000000-0000-0000-0000-00000000000b', 'b@example.com'),
  ('00000000-0000-0000-0000-00000000000c', null), ('00000000-0000-0000-0000-00000000000d', 'd@example.com'),
  ('00000000-0000-0000-0000-00000000000f', 'f@example.com'), ('00000000-0000-0000-0000-0000000000aa', 'k@example.com');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000d';
insert into public.case_companies (case_id, email) values ('vaka-01', 'f@example.com');
insert into public.ideas (id, owner_id, case_id, title, category) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000a', 'vaka-01', 'Cıvatalı bahçe çit direği bağlantısı', 'Vaka 01 · Cıvata'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-00000000000a', 'vaka-01', 'Gizlenmiş bir deneme fikri burada', 'Mutfak'),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-00000000000b', null, 'B kişisinin kendi deneme fikri', 'Mutfak'),
  ('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-0000000000aa', 'vaka-01', 'Kazanan olan deneme fikri burada', 'Mutfak');
update public.ideas set hidden = true where id = '22222222-2222-2222-2222-222222222222';
insert into public.demands (idea_id, member_id, price) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 200),
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000c', 300),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-00000000000b', 900),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-00000000000c', 50);
insert into public.ratings (idea_id, member_id, criterion, score) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'd', 4),
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000c', 'd', 2);

-- a visitor without an account: totals yes, rows no
set role anon;
do $$ declare r record; begin
  if (select count(*) from public.demands) <> 0 or (select count(*) from public.ratings) <> 0 then raise exception 'ziyaretçi kişilerin fiyat ya da puanını okuyor'; end if;
  select * into r from public.idea_cards where id = '11111111-1111-1111-1111-111111111111';
  if r.buyers <> 2 or r.avg_price <> 250 or r.raters <> 2 or r.score_d <> 3 then raise exception 'toplamlar yanlış: %', row_to_json(r); end if;
  select * into r from public.idea_summary where idea_id = '11111111-1111-1111-1111-111111111111';
  if r.buyers <> 2 or r.avg_price <> 250 then raise exception 'özet yanlış: %', row_to_json(r); end if;
  if exists (select 1 from public.idea_totals('22222222-2222-2222-2222-222222222222')) then raise exception 'gizli fikrin toplamı görünüyor'; end if;
  begin perform public.case_prices('vaka-01'); raise exception 'anon fiyatları okuyor' using errcode = 'XX000'; exception when insufficient_privilege then null; end;
  begin perform public.delete_my_account(); raise exception 'anon hesap silebiliyor' using errcode = 'XX000'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- B: own rows only, and still changes and takes back an own demand; not a company, so no prices
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  if (select count(*) from public.demands) <> 2 or exists (select 1 from public.demands where member_id <> auth.uid()) then raise exception 'B başkasının fiyatını görüyor'; end if;
  if (select count(*) from public.ratings) <> 1 then raise exception 'B başkasının puanını görüyor'; end if;
  if exists (select 1 from public.case_prices('vaka-01')) then raise exception 'firma olmayan fiyatları görüyor'; end if;
end $$;
insert into public.ratings (idea_id, member_id, criterion, score) values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'd', 5)
  on conflict (idea_id, member_id, criterion) do update set score = excluded.score;
select public.place_demand('11111111-1111-1111-1111-111111111111', 220, 'abcdefghijklmnop1234');
do $$ begin
  if (select price from public.demands where idea_id = '11111111-1111-1111-1111-111111111111') <> 220 then raise exception 'B fiyatını değiştiremedi'; end if;
  begin perform public.purge_old_data(); raise exception 'üye saklama temizliğini çalıştırabiliyor' using errcode = 'XX000'; exception when insufficient_privilege then null; end;
end $$;
-- the company: prices without people; the admin: every row
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000f';
do $$ begin
  if (select array_agg(price) from public.case_prices('vaka-01')) <> array[220, 300] then raise exception 'firma fiyatları yanlış (gizli fikir sayılmaz)'; end if;
  if exists (select 1 from public.demands) then raise exception 'firma kişilerin satırlarını görüyor'; end if;
end $$;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
do $$ begin
  if (select count(*) from public.demands) <> 4 then raise exception 'yönetici bütün satırları göremiyor'; end if;
  begin perform public.delete_my_account(); raise exception 'yönetici kendini siliyor' using errcode = 'XX000'; exception when raise_exception then null; end;
end $$;
reset role;

-- B deletes the account: everything of B goes, C's and A's stay
insert into public.contact_messages (sender_id, email, message) values
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', 'Merhaba, görüşmek isteriz.'), ('00000000-0000-0000-0000-00000000000c', 'c@example.com', 'Merhaba, ben de yazdım.');
insert into public.case_applications (sender_id, company, email, stock, case_id) values
  ('00000000-0000-0000-0000-00000000000b', 'Örnek', 'b@example.com', 'menteşe', null), ('00000000-0000-0000-0000-00000000000b', 'Örnek', 'b@example.com', 'cıvata', 'vaka-01');
insert into public.site_events (device, kind, path) values ('abcdefghijklmnop1234', 'page', '/'), ('zzzzzzzzzzzzzzzz9999', 'page', '/');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.delete_my_account();
reset role;
do $$ declare b uuid := '00000000-0000-0000-0000-00000000000b'; begin
  if exists (select 1 from auth.users where id = b) or exists (select 1 from public.profiles where id = b) then raise exception 'hesap duruyor'; end if;
  if exists (select 1 from public.ideas where owner_id = b) or exists (select 1 from public.demands where member_id = b)
    or exists (select 1 from public.ratings where member_id = b) then raise exception 'B''nin kayıtları duruyor'; end if;
  if (select count(*) from public.contact_messages) <> 1 then raise exception 'mesajlar yanlış silindi'; end if;
  if (select array_agg(case_id) from public.case_applications) <> array['vaka-01'] then raise exception 'başvurular yanlış silindi'; end if;
  if (select array_agg(device) from public.site_events) <> array['zzzzzzzzzzzzzzzz9999'] then raise exception 'ölçüm kayıtları yanlış silindi'; end if;
  if (select count(*) from public.ideas) <> 3 or (select count(*) from public.demands) <> 1 then raise exception 'başkasının kaydı da silindi'; end if;
end $$;

-- the writer of a winning idea is not deleted by a click
update public.cases set winner_idea_id = '44444444-4444-4444-4444-444444444444' where id = 'vaka-01';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000aa';
do $$ begin
  perform public.delete_my_account(); raise exception 'kazananın hesabı silindi' using errcode = 'XX000';
exception when raise_exception then null; end $$;
reset role;

-- storage periods: what is past its time goes, the rest stays
insert into public.contact_messages (email, message) values ('eski@example.com', 'Üç yıl önce yazılmış.');
insert into public.error_logs (message) values ('eski hata'), ('yeni hata');
insert into public.notify_requests (member_id, email, idea_id, kind, sent_at) values
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com', '11111111-1111-1111-1111-111111111111', 'alirdim', now() - interval '7 months'),
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', '11111111-1111-1111-1111-111111111111', 'fikrim', null);
-- the database writes the time itself, so the old ones are aged afterwards
update public.contact_messages set created_at = now() - interval '3 years' where email = 'eski@example.com';
update public.error_logs set created_at = now() - interval '100 days' where message = 'eski hata';
update public.case_applications set created_at = now() - interval '5 years';
select public.purge_old_data();
do $$ begin
  if exists (select 1 from public.contact_messages where email = 'eski@example.com') or exists (select 1 from public.error_logs where message = 'eski hata')
    or exists (select 1 from public.notify_requests where sent_at is not null) then raise exception 'süresi dolan kayıt duruyor'; end if;
  if (select count(*) from public.contact_messages) <> 1 or not exists (select 1 from public.error_logs where message = 'yeni hata')
    or (select count(*) from public.notify_requests) <> 1 or (select count(*) from public.case_applications) <> 1 then raise exception 'süresi dolmayan kayıt silindi'; end if;
end $$;

select 'kvkk kontrolleri tamam' as sonuc;
