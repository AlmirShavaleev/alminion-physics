CREATE OR REPLACE FUNCTION public.notify_homework_checked()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  lesson_title text;
  notif_title text;
  notif_message text;
  comment_preview text;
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
      IF NEW.teacher_comment IS NOT NULL AND NEW.teacher_comment <> '' THEN
        comment_preview := left(NEW.teacher_comment, 100);
        notif_message := notif_message || ' Комментарий: ' || comment_preview;
        IF length(NEW.teacher_comment) > 100 THEN
          notif_message := notif_message || '…';
        END IF;
      END IF;
    ELSE
      notif_title := 'ДЗ на доработку ✏️';
      notif_message := 'Ваше домашнее задание по теме «' || COALESCE(lesson_title, 'Урок') || '» требует доработки.';
      IF NEW.teacher_comment IS NOT NULL AND NEW.teacher_comment <> '' THEN
        comment_preview := left(NEW.teacher_comment, 100);
        notif_message := notif_message || ' Комментарий преподавателя: ' || comment_preview;
        IF length(NEW.teacher_comment) > 100 THEN
          notif_message := notif_message || '…';
        END IF;
      END IF;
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
$function$;