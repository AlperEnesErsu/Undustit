-- Checks for supabase/27-eposta-tercih.sql (run by tests/sql/calistir.sh after olcum.sql). Users: A writes ideas,
-- B comments, C is someone else. The CI chain stops at 18, so the English tables 27 uses and notify_event() (25,
-- which calls the network) get small stand-ins here; the stand-in only writes down what would have been sent.
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000c') on conflict do nothing;
create table if not exists public.ideas (id uuid primary key, title text not null, hidden boolean not null default false);
alter table public.ideas add column if not exists owner_id uuid;
create table if not exists public.comments (id uuid primary key default gen_random_uuid(), idea_id uuid not null, member_id uuid not null,
  kind text not null default 'yorum', body text not null, display_name text not null default '', hidden boolean not null default false,
  created_at timestamptz not null default now());
create table if not exists public.giden_bildirim (olay text, id text);
create or replace function public.notify_event(p_olay text, p_id text) returns void language sql security definer set search_path = public as
  $$ insert into public.giden_bildirim values (p_olay, p_id) $$;
insert into public.ideas (id, title, owner_id) values
  ('a1111111-1111-1111-1111-111111111111', 'A''nın fikri', '00000000-0000-0000-0000-00000000000a'),
  ('a2222222-2222-2222-2222-222222222222', 'A''nın gizli fikri', '00000000-0000-0000-0000-00000000000a') on conflict do nothing;
update public.ideas set hidden = true where id = 'a2222222-2222-2222-2222-222222222222';

\i supabase/27-eposta-tercih.sql
\i supabase/27-eposta-tercih.sql

-- a comment from someone else tells the writer once; more comments within 6 hours, the writer's own comment and a
-- comment on a hidden idea do not
insert into public.comments (idea_id, member_id, body) values ('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'Güzel fikir');
insert into public.comments (idea_id, member_id, body) values ('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000c', 'Ben de alırdım');
insert into public.comments (idea_id, member_id, body) values ('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000a', 'Teşekkürler');
insert into public.comments (idea_id, member_id, body) values ('a2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-00000000000b', 'Gizliye yorum');
do $$ begin
  if (select count(*) from public.giden_bildirim where olay = 'yorum') <> 1 then
    raise exception 'yorum bildirimi bir kez gitmeli: %', (select json_agg(g) from public.giden_bildirim g); end if;
end $$;
-- six hours later the next comment tells again
update public.comment_notices set sent_at = now() - interval '7 hours';
insert into public.comments (idea_id, member_id, body) values ('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000c', 'Bir şey daha');
do $$ begin
  if (select count(*) from public.giden_bildirim where olay = 'yorum') <> 2 then raise exception 'altı saat sonra yeniden gitmeli'; end if;
end $$;

-- preferences: each person their own row; the token is the database's
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.email_prefs (member_id, comments, results, news) values ('00000000-0000-0000-0000-00000000000a', true, true, true);
update public.email_prefs set news = false where member_id = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  update public.email_prefs set token = gen_random_uuid() where member_id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'üye kendi anahtarını değiştirebiliyor';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.email_prefs (member_id) values ('00000000-0000-0000-0000-00000000000c');
  raise exception 'üye başkasının tercihini yazabiliyor';
exception when insufficient_privilege or check_violation then null; end $$;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  if exists (select 1 from public.email_prefs) then raise exception 'B, A''nın tercihini görüyor'; end if;
end $$;
reset role;

-- the link in the e-mail switches one kind off without a sign-in; a wrong token or kind does nothing
set role anon;
do $$ begin
  perform 1 from public.email_prefs;
  raise exception 'anon tercihleri okuyabiliyor';
exception when insufficient_privilege then null; end $$;
reset role;
create temp table anahtar as select token from public.email_prefs where member_id = '00000000-0000-0000-0000-00000000000a';
grant select on anahtar to anon;
set role anon;
do $$ declare t uuid := (select token from anahtar); begin
  if public.unsubscribe(t, 'comments') <> 'tamam' then raise exception 'abonelik bitmedi'; end if;
  if public.unsubscribe(gen_random_uuid(), 'comments') <> 'yok' then raise exception 'yanlış anahtar bir şey yaptı'; end if;
  if public.unsubscribe(t, 'herhangi') <> 'gecersiz' then raise exception 'geçersiz tür kabul edildi'; end if;
end $$;
reset role;
do $$ declare r record; begin
  select * into r from public.email_prefs where member_id = '00000000-0000-0000-0000-00000000000a';
  if r.comments or not r.results or r.news then raise exception 'tercihler yanlış: %', row_to_json(r); end if;
end $$;

select 'e-posta kontrolleri tamam' as sonuc;
