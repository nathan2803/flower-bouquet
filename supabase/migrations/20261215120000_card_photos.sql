-- Photos for birthday cards. The maker resizes each picture and saves it under
-- an unguessable folder, `card-photos/<12 chars>/<8 chars>.jpg`; the card link
-- carries those names, so only people with the link know where the pictures are.
-- The bucket is public to read by exact address. Nobody can list it, replace a
-- file or delete one: the only thing the site's public key can do is add a new
-- .jpg of at most 1.2 MB under a correctly named path.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-photos', 'card-photos', true, 1200000, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "add card photos" on storage.objects
  for insert to anon
  with check (
    bucket_id = 'card-photos'
    and name ~ '^[A-Za-z0-9_-]{12}/[A-Za-z0-9_-]{8}\.jpg$'
  );
