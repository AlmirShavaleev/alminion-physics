
CREATE TABLE public.section_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_number integer NOT NULL CHECK (section_number >= 1 AND section_number <= 19),
  category text NOT NULL CHECK (category IN ('cheatsheets', 'guides', 'theory')),
  title text NOT NULL,
  file_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.section_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Materials are viewable by everyone"
  ON public.section_materials FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert materials"
  ON public.section_materials FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update materials"
  ON public.section_materials FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete materials"
  ON public.section_materials FOR DELETE
  USING (has_role(auth.uid(), 'admin'));
