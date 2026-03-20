-- Allow editors to view all homework submissions
CREATE POLICY "Editors can view all submissions"
ON public.homework_submissions
FOR SELECT
USING (public.has_role(auth.uid(), 'editor'::app_role));

-- Allow editors to update all homework submissions
CREATE POLICY "Editors can update all submissions"
ON public.homework_submissions
FOR UPDATE
USING (public.has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'editor'::app_role));

-- Allow editors to view all profiles (for homework admin)
CREATE POLICY "Editors can view all profiles"
ON public.profiles
FOR SELECT
USING (public.has_role(auth.uid(), 'editor'::app_role));