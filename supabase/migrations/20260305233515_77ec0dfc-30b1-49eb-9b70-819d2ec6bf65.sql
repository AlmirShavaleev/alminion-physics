
-- Create lessons table
CREATE TABLE public.lessons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  section_number INTEGER NOT NULL CHECK (section_number BETWEEN 13 AND 19),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  video_url TEXT,
  pdf_path TEXT,
  worksheet_path TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- Lessons are publicly readable (no login required)
CREATE POLICY "Lessons are viewable by everyone"
  ON public.lessons FOR SELECT
  USING (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_lessons_updated_at
  BEFORE UPDATE ON public.lessons
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for section queries
CREATE INDEX idx_lessons_section ON public.lessons (section_number, sort_order);

-- Create storage bucket for materials (public read)
INSERT INTO storage.buckets (id, name, public)
VALUES ('materials', 'materials', true);

-- Anyone can view materials
CREATE POLICY "Materials are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'materials');

-- Allow uploads to materials bucket
CREATE POLICY "Allow uploads to materials"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'materials');

CREATE POLICY "Allow updates to materials"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'materials');

CREATE POLICY "Allow deletes from materials"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'materials');
