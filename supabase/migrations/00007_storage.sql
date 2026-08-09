-- 00007_storage.sql
-- Storage buckets + policies.
-- Uploads are performed by server-side routes using the service role
-- (which bypasses RLS), so write policies are intentionally minimal.

insert into storage.buckets (id, name, public)
values
  ('product-images', 'product-images', true),
  ('logos', 'logos', true),
  ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- product-images: public read, no client writes
create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

-- logos: public read, no client writes
create policy "logos_public_read" on storage.objects
  for select using (bucket_id = 'logos');

-- payment-proofs: private. Only tenant admins / super admins read.
-- The service role performs uploads; reads are gated by object path /tenant_id/.
create policy "payment_proofs_tenant_read" on storage.objects
  for select using (
    bucket_id = 'payment-proofs'
    and (
      public.is_super_admin()
      or (
        auth.uid() is not null
        and public.current_tenant_id() is not null
        and (storage.foldername(name))[1] = public.current_tenant_id()::text
      )
    )
  );
