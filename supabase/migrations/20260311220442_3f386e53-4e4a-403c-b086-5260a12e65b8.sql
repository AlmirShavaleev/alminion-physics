
-- Create feedback_reports table
CREATE TABLE public.feedback_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  user_id UUID,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'other',
  message TEXT NOT NULL DEFAULT '',
  page_url TEXT NOT NULL DEFAULT '',
  screenshot_url TEXT,
  status TEXT NOT NULL DEFAULT 'new'
);

-- Enable RLS
ALTER TABLE public.feedback_reports ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can insert feedback
CREATE POLICY "Authenticated users can insert feedback"
ON public.feedback_reports FOR INSERT TO authenticated
WITH CHECK (true);

-- Anon users can also insert feedback
CREATE POLICY "Anon users can insert feedback"
ON public.feedback_reports FOR INSERT TO anon
WITH CHECK (true);

-- Admins can view all feedback
CREATE POLICY "Admins can view all feedback"
ON public.feedback_reports FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update feedback status
CREATE POLICY "Admins can update feedback"
ON public.feedback_reports FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete feedback
CREATE POLICY "Admins can delete feedback"
ON public.feedback_reports FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create storage bucket for feedback screenshots
INSERT INTO storage.buckets (id, name, public) VALUES ('feedback', 'feedback', true);

-- Allow authenticated users to upload to feedback bucket
CREATE POLICY "Anyone can upload feedback screenshots"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'feedback');

-- Allow public read of feedback screenshots
CREATE POLICY "Public can read feedback screenshots"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'feedback');
