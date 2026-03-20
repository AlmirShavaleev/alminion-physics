
-- Create homework_submissions table
CREATE TABLE public.homework_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

-- Enable RLS
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;

-- Users can view their own submissions
CREATE POLICY "Users can view own submissions"
ON public.homework_submissions FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert own submissions
CREATE POLICY "Users can insert own submissions"
ON public.homework_submissions FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update own submissions (for replacing files)
CREATE POLICY "Users can update own submissions"
ON public.homework_submissions FOR UPDATE
USING (auth.uid() = user_id);

-- Admins can view all submissions
CREATE POLICY "Admins can view all submissions"
ON public.homework_submissions FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Create homework storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('homework', 'homework', false);

-- Storage policies: users can upload to their own folder
CREATE POLICY "Users can upload homework"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'homework' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Users can read their own homework files
CREATE POLICY "Users can read own homework"
ON storage.objects FOR SELECT
USING (bucket_id = 'homework' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Users can update (replace) their own homework files
CREATE POLICY "Users can update own homework"
ON storage.objects FOR UPDATE
USING (bucket_id = 'homework' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Users can delete their own homework files
CREATE POLICY "Users can delete own homework"
ON storage.objects FOR DELETE
USING (bucket_id = 'homework' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Admins can read all homework files
CREATE POLICY "Admins can read all homework"
ON storage.objects FOR SELECT
USING (bucket_id = 'homework' AND public.has_role(auth.uid(), 'admin'));
