
ALTER TABLE public.lessons DROP CONSTRAINT lessons_section_number_check;
ALTER TABLE public.lessons ADD CONSTRAINT lessons_section_number_check CHECK (section_number >= 1 AND section_number <= 19);
