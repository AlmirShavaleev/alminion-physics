import { useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useHomeworkSubmission, useUploadHomework } from "@/hooks/useHomework";
import { useProgress } from "@/hooks/useProgress";
import { Button } from "@/components/ui/button";
import { Upload, FileCheck, RefreshCw, FileText, Clock, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { HomeworkStatusBadge } from "@/components/HomeworkStatusBadge";
import { TeacherFeedback } from "@/components/TeacherFeedback";

interface HomeworkUploadProps {
  lessonId: string;
  worksheetHwUrl: string | null;
}

export function HomeworkUpload({ lessonId, worksheetHwUrl }: HomeworkUploadProps) {
  const { user } = useAuth();
  const { data: submission, isLoading } = useHomeworkSubmission(lessonId);
  const uploadMutation = useUploadHomework(lessonId);
  const { startLesson, refreshProgress } = useProgress();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Auto-start lesson if not started
      await startLesson(lessonId);
      uploadMutation.mutate(file, {
        onSuccess: () => {
          // Trigger will update progress to 'submitted', refresh to pick it up
          setTimeout(() => refreshProgress(), 500);
        },
      });
      e.target.value = "";
    }
  };

  if (!user) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 p-6 text-center">
        <AlertCircle className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-50" />
        <p className="text-sm text-muted-foreground mb-3">Войдите в аккаунт, чтобы отправить домашнее задание</p>
        <Link to="/auth"><Button variant="outline" size="sm">Войти</Button></Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="text-sm text-muted-foreground py-4">Загрузка...</div>;
  }

  return (
    <div className="space-y-4">
      {worksheetHwUrl && (
        <a href={worksheetHwUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" className="gap-2 w-full sm:w-auto">
            <FileText className="h-4 w-4" /> Скачать рабочий лист ДЗ
          </Button>
        </a>
      )}

      <div className={`rounded-lg border p-4 ${submission ? "border-primary/30 bg-primary/5" : "border-border bg-muted/40"}`}>
        <div className="flex items-start gap-3">
          {submission ? (
            <FileCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          ) : (
            <Upload className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className={`text-sm font-medium ${submission ? "text-primary" : "text-muted-foreground"}`}>
                {submission ? "ДЗ отправлено" : "ДЗ не отправлено"}
              </p>
              {submission && <HomeworkStatusBadge status={submission.status} />}
            </div>
            {submission && (
              <div className="mt-1.5 space-y-0.5">
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3 w-3" />
                  {submission.original_filename}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3 w-3" />
                  {new Date(submission.submitted_at).toLocaleString("ru-RU", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            )}
            {submission?.teacher_comment && (
              <TeacherFeedback comment={submission.teacher_comment} status={submission.status} />
            )}
          </div>
        </div>

        <div className="mt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadMutation.isPending}
            variant={submission ? "outline" : "default"}
            className="gap-2"
          >
            {uploadMutation.isPending ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Загрузка...
              </>
            ) : submission ? (
              <>
                <RefreshCw className="h-4 w-4" /> Заменить PDF
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" /> Загрузить PDF
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground mt-2">Только PDF, максимум 15 МБ</p>
        </div>
      </div>
    </div>
  );
}
