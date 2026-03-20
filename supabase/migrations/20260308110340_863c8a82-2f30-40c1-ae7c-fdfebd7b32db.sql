
-- Add status column to user_progress
ALTER TABLE public.user_progress ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'not_started';

-- Migrate existing data
UPDATE public.user_progress SET status = 'completed' WHERE completed = true;
UPDATE public.user_progress SET status = 'in_progress' WHERE completed = false;

-- Create trigger function to sync homework status to user_progress
CREATE OR REPLACE FUNCTION public.sync_homework_to_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'approved' THEN
    INSERT INTO public.user_progress (user_id, lesson_id, status, completed)
    VALUES (NEW.user_id, NEW.lesson_id, 'completed', true)
    ON CONFLICT (user_id, lesson_id)
    DO UPDATE SET status = 'completed', completed = true, completed_at = now();
  ELSIF NEW.status = 'revision_requested' THEN
    INSERT INTO public.user_progress (user_id, lesson_id, status, completed)
    VALUES (NEW.user_id, NEW.lesson_id, 'revision_requested', false)
    ON CONFLICT (user_id, lesson_id)
    DO UPDATE SET status = 'revision_requested', completed = false;
  ELSIF NEW.status = 'submitted' THEN
    INSERT INTO public.user_progress (user_id, lesson_id, status, completed)
    VALUES (NEW.user_id, NEW.lesson_id, 'submitted', false)
    ON CONFLICT (user_id, lesson_id)
    DO UPDATE SET status = 'submitted', completed = false;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS on_homework_status_change ON public.homework_submissions;
CREATE TRIGGER on_homework_status_change
  AFTER INSERT OR UPDATE OF status ON public.homework_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_homework_to_progress();
