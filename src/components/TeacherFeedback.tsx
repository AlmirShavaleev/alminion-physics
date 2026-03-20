import { MessageSquare, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface TeacherFeedbackProps {
  comment: string;
  status?: string;
}

export function TeacherFeedback({ comment, status }: TeacherFeedbackProps) {
  const isRevision = status === "revision_requested";
  
  return (
    <div className={cn(
      "rounded-lg border p-4 mt-3",
      isRevision 
        ? "border-destructive/40 bg-destructive/10" 
        : "border-primary/20 bg-primary/5"
    )}>
      <div className="flex items-start gap-2.5">
        {isRevision ? (
          <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
        ) : (
          <MessageSquare className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        )}
        <div className="min-w-0">
          <p className={cn(
            "text-xs font-medium mb-1",
            isRevision ? "text-destructive" : "text-primary"
          )}>
            {isRevision ? "Требуется доработка" : "Обратная связь учителя"}
          </p>
          <p className="text-sm text-foreground whitespace-pre-wrap">{comment}</p>
        </div>
      </div>
    </div>
  );
}
