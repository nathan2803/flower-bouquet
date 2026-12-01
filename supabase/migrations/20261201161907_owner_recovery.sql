-- Change the owner password from the site, and reset it with a security question.
-- A question is weaker than a password (chosen knowing that), so the answer is
-- only stored hashed and three wrong answers stop resets for 24 hours.
-- The first password is still set in the SQL editor, which also clears a lock.
alter table private.owner add column question text, add column answer_hash text,
  add column tries int not null default 0, add column locked_until timestamptz;

create or replace function private.set_owner_password(password text) returns text
language plpgsql set search_path = '' as $$
begin
  if char_length(coalesce(password, '')) < 12 then raise exception 'Use at least 12 characters'; end if;
  insert into private.owner (password_hash) values (extensions.crypt(password, extensions.gen_salt('bf', 10)))
  on conflict (id) do update set password_hash = excluded.password_hash, tries = 0, locked_until = null;
  return 'Owner password saved';
end $$;

create function private.check_owner(password text) returns void language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from private.owner o where o.password_hash = extensions.crypt(check_owner.password, o.password_hash)) then
    raise exception 'Wrong password' using errcode = '28P01';
  end if;
end $$;

-- Answers ignore capitals and extra spaces.
create function private.plain(answer text) returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(coalesce(answer, '')), '\s+', ' ', 'g'))
$$;

revoke all on function private.check_owner(text), private.plain(text) from public;

create function public.change_owner_password(password text, new_password text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_owner(password);
  return private.set_owner_password(new_password);
end $$;

create function public.set_security_question(password text, question text, answer text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_owner(password);
  if char_length(btrim(coalesce(question, ''))) not between 5 and 200 then raise exception 'Write a question of 5 to 200 characters'; end if;
  if char_length(private.plain(answer)) < 6 then raise exception 'Use an answer of at least 6 characters'; end if;
  update private.owner o set question = btrim(set_security_question.question),
    answer_hash = extensions.crypt(private.plain(answer), extensions.gen_salt('bf', 10)), tries = 0, locked_until = null
  where o.id;
  return 'Security question saved';
end $$;

create function public.security_question() returns text language sql stable security definer set search_path = '' as $$
  select o.question from private.owner o
$$;

-- Returns a word instead of raising: an error would undo the count of wrong tries.
create function public.reset_owner_password(answer text, new_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare o private.owner;
begin
  select * into o from private.owner for update; -- one guess at a time
  if o.answer_hash is null then return 'none'; end if;
  if o.locked_until > now() then return 'locked'; end if;
  if char_length(coalesce(new_password, '')) < 12 then return 'short'; end if;
  if extensions.crypt(private.plain(answer), o.answer_hash) <> o.answer_hash then
    update private.owner p set tries = case when o.tries >= 2 then 0 else o.tries + 1 end,
      locked_until = case when o.tries >= 2 then now() + interval '24 hours' end
    where p.id;
    return case when o.tries >= 2 then 'locked' else 'wrong' end;
  end if;
  perform private.set_owner_password(new_password);
  return 'ok';
end $$;

revoke all on function public.change_owner_password(text, text), public.set_security_question(text, text, text),
  public.security_question(), public.reset_owner_password(text, text) from public, authenticated;
grant execute on function public.change_owner_password(text, text), public.set_security_question(text, text, text),
  public.security_question(), public.reset_owner_password(text, text) to anon;
