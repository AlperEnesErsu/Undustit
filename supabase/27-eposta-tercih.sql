-- Undustit · migration 27: e-mail preferences, one-click unsubscribe, and a notice when an idea gets a comment.
-- Run after 26-olcum.sql. Safe to run again.
--
-- email_prefs: one row per account with an address. comments (someone commented on my idea) and results (my idea
-- won) are on until switched off; news (streams, workshops, announcements) is off until switched on. The person
-- reads and changes their own row on "Benim"; every e-mail carries a link with the row's token to /abonelik/, which
-- switches one kind off through unsubscribe() without signing in. Transactional mail (sign-in links, a company's
-- own application) does not ask.
-- comments → the "bildirim" Edge Function (25-bildirim.sql's notify_event) with olay 'yorum'; the function checks
-- the owner's address and preference. One notice per idea per 6 hours (comment_notices), none for the writer's own
-- comment or for hidden ideas, so a lively thread does not become a flood.

create table if not exists public.email_prefs (
  member_id uuid primary key references auth.users (id) on delete cascade,
  comments boolean not null default true,
  results boolean not null default true,
  news boolean not null default false,
  token uuid not null default gen_random_uuid() unique,
  updated_at timestamptz not null default now()
);
comment on table public.email_prefs is 'What a person wants by e-mail; token is for the unsubscribe link (/abonelik/?t=).';
alter table public.email_prefs enable row level security;
drop policy if exists email_prefs_own on public.email_prefs;
create policy email_prefs_own on public.email_prefs for all to authenticated
  using (member_id = auth.uid()) with check (member_id = auth.uid());
revoke all on public.email_prefs from anon, authenticated;
-- the token is made here, never chosen or changed by the person
grant select on public.email_prefs to authenticated;
grant insert (member_id, comments, results, news), update (comments, results, news) on public.email_prefs to authenticated;

create or replace function public.email_prefs_touch() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists email_prefs_touch on public.email_prefs;
create trigger email_prefs_touch before update on public.email_prefs for each row execute function public.email_prefs_touch();

-- the link in an e-mail: one kind off ('comments', 'results', 'news') or all of them; says what it did
create or replace function public.unsubscribe(p_token uuid, p_kind text) returns text
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_kind not in ('comments', 'results', 'news', 'all') then return 'gecersiz'; end if;
  update public.email_prefs set
    comments = case when p_kind in ('comments', 'all') then false else comments end,
    results  = case when p_kind in ('results', 'all') then false else results end,
    news     = case when p_kind in ('news', 'all') then false else news end
  where token = p_token;
  get diagnostics n = row_count;
  return case when n = 1 then 'tamam' else 'yok' end;
end $$;
revoke all on function public.unsubscribe(uuid, text) from public;
grant execute on function public.unsubscribe(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------------- a comment on someone's idea
create table if not exists public.comment_notices (
  idea_id uuid primary key references public.ideas (id) on delete cascade,
  sent_at timestamptz not null default now()
);
comment on table public.comment_notices is 'When the idea''s writer was last told about a comment (at most once per 6 hours).';
alter table public.comment_notices enable row level security;   -- no policies: only the trigger writes it
revoke all on public.comment_notices from anon, authenticated;

create or replace function public.comments_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare sahip uuid; gizli boolean;
begin
  select owner_id, hidden into sahip, gizli from public.ideas where id = new.idea_id;
  if sahip is null or gizli or sahip = new.member_id then return new; end if;
  insert into public.comment_notices (idea_id, sent_at) values (new.idea_id, now())
  on conflict (idea_id) do update set sent_at = now() where public.comment_notices.sent_at < now() - interval '6 hours';
  if found then perform public.notify_event('yorum', new.id::text); end if;
  return new;
exception when others then
  return new;   -- a notice that cannot go out never stops the comment
end $$;
revoke all on function public.comments_notify() from public, anon, authenticated;
drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments for each row execute function public.comments_notify();
