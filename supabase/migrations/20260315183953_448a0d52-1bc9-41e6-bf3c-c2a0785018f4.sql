
-- Remove duplicate policy
DROP POLICY IF EXISTS "Admins can read homework files" ON storage.objects;

-- Add editor read access to homework bucket
CREATE POLICY "Editors can read homework files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'homework'
  AND has_role(auth.uid(), 'editor'::app_role)
);
