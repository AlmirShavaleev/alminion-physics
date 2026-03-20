
-- Add editor policies for section_materials (insert, update, delete)
CREATE POLICY "Editors can insert materials"
ON public.section_materials
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Editors can update materials"
ON public.section_materials
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Editors can delete materials"
ON public.section_materials
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'editor'::app_role));

-- Add editor policies for lessons (insert, update, delete)
CREATE POLICY "Editors can insert lessons"
ON public.lessons
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Editors can update lessons"
ON public.lessons
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Editors can delete lessons"
ON public.lessons
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'editor'::app_role));
