-- Replies to a gift. No accounts: a gift link carries a "box" (a hash of a key
-- kept in the sender's browser). Anyone with the link can add a reply to the
-- box; only a request carrying the key (header x-reply-key) can read it.
create table public.replies (
  id bigint generated always as identity primary key,
  box text not null check (box ~ '^[0-9a-f]{24}$'),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  message text not null check (char_length(btrim(message)) between 1 and 300),
  created_at timestamptz not null default now()
);

alter table public.replies enable row level security;
revoke all on public.replies from anon, authenticated;
grant select, insert (box, name, message) on public.replies to anon;

create policy "reply" on public.replies for insert to anon with check (true);

create policy "sender reads" on public.replies for select to anon using (
  box = left(encode(sha256(convert_to(
    coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-reply-key', ''),
    'UTF8')), 'hex'), 24)
);
