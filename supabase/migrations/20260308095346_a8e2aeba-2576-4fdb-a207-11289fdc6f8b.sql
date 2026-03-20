-- Admin can update any submission (to change status)
CREATE POLICY "Admins can update all submissions"
ON public.homework_submissions
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Admin can read all profiles (to see student names)
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admin can read homework files from storage
CREATE POLICY "Admins can read homework files"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'homework' AND public.has_role(auth.uid(), 'admin'));