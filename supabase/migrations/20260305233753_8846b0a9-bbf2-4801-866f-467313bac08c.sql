
-- Allow insert/update/delete on lessons (admin is client-side password protected)
CREATE POLICY "Allow lesson management"
  ON public.lessons FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow lesson updates"
  ON public.lessons FOR UPDATE
  USING (true);

CREATE POLICY "Allow lesson deletes"
  ON public.lessons FOR DELETE
  USING (true);
