-- Short gift links: ?s=<11 characters> instead of the whole design in the URL.
-- The id is the first 8 bytes of SHA-256 of the data (computed by the site), so
-- saving the same gift twice is a no-op. Nobody can list or change rows: the
-- only way in is insert, the only way out is asking for one id.
create table public.short_gifts (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{11}$'),
  data text not null check (char_length(data) between 20 and 6000 and data ~ '^[A-Za-z0-9_-]+$'),
  created_at timestamptz not null default now()
);

alter table public.short_gifts enable row level security;
revoke all on public.short_gifts from anon, authenticated;
grant insert (id, data) on public.short_gifts to anon;
create policy "add" on public.short_gifts for insert to anon with check (true);

create function public.short_gift(code text) returns text
language sql stable security definer set search_path = '' as $$
  select data from public.short_gifts where id = code
$$;
revoke all on function public.short_gift(text) from public, authenticated;
grant execute on function public.short_gift(text) to anon;
