
-- Storage policies for materials bucket: allow admins to upload, update, delete
CREATE POLICY "Admins can upload materials"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'materials'
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can update materials"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'materials'
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete materials"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'materials'
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Public can read materials"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'materials');
