-- One password for the site's owner that reads every reply, from any browser.
-- Only its bcrypt hash is stored, in a schema the API can't reach.
create schema if not exists private;
create table private.owner (id boolean primary key default true check (id), password_hash text not null);
alter table private.owner enable row level security; -- no policies: only the functions below reach it

-- Run by the owner in the SQL editor: select private.set_owner_password('...');
create function private.set_owner_password(password text) returns text
language plpgsql set search_path = '' as $$
begin
  if char_length(coalesce(password, '')) < 12 then
    raise exception 'Use at least 12 characters';
  end if;
  insert into private.owner (password_hash) values (extensions.crypt(password, extensions.gen_salt('bf', 10)))
  on conflict (id) do update set password_hash = excluded.password_hash;
  return 'Owner password saved';
end $$;
revoke all on function private.set_owner_password(text) from public;

-- security definer on purpose: it reads past the row rules, behind the password.
create function public.all_replies(password text) returns setof public.replies
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.owner o where o.password_hash = extensions.crypt(all_replies.password, o.password_hash)) then
    raise exception 'Wrong password' using errcode = '28P01';
  end if;
  return query select * from public.replies order by created_at desc;
end $$;
revoke all on function public.all_replies(text) from public, authenticated;
grant execute on function public.all_replies(text) to anon;
