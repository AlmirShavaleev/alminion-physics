ALTER TABLE public.lessons ADD COLUMN subtopic text DEFAULT NULL;

-- Set default subtopic for existing section 18 lessons
UPDATE public.lessons SET subtopic = 'functions' WHERE section_number = 18;