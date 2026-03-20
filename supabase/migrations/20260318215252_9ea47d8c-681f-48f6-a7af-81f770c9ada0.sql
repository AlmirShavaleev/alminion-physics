-- Notifications table
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'general',
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast lookup
CREATE INDEX idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);

-- RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Trigger: auto-create notification when homework status changes
CREATE OR REPLACE FUNCTION public.notify_homework_checked()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lesson_title text;
  notif_title text;
  notif_message text;
BEGIN
  IF (OLD.status IS DISTINCT FROM NEW.status)
     AND NEW.status IN ('approved', 'revision_requested')
  THEN
    SELECT title INTO lesson_title
    FROM public.lessons
    WHERE id = NEW.lesson_id;

    IF NEW.status = 'approved' THEN
      notif_title := 'ДЗ принято ✅';
      notif_message := 'Ваше домашнее задание по теме «' || COALESCE(lesson_title, 'Урок') || '» принято!';
    ELSE
      notif_title := 'ДЗ на доработку ✏️';
      notif_message := 'Ваше домашнее задание по теме «' || COALESCE(lesson_title, 'Урок') || '» требует доработки.';
    END IF;

    INSERT INTO public.notifications (user_id, type, title, message, metadata)
    VALUES (
      NEW.user_id,
      'homework_checked',
      notif_title,
      notif_message,
      jsonb_build_object('lesson_id', NEW.lesson_id, 'submission_id', NEW.id, 'status', NEW.status)
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_homework_checked
  AFTER UPDATE ON public.homework_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_homework_checked();