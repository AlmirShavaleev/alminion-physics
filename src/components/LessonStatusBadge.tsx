import { Badge } from "@/components/ui/badge";
import { Circle, Play, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";

export type LessonStatus = "not_started" | "in_progress" | "submitted" | "revision_requested" | "completed";

const STATUS_CONFIG: Record<LessonStatus, { label: string; icon: typeof Circle; className: string }> = {
  not_started: {
    label: "Не начато",
    icon: Circle,
    className: "bg-muted text-muted-foreground border-border",
  },
  in_progress: {
    label: "В процессе",
    icon: Play,
    className: "bg-accent text-accent-foreground border-accent",
  },
  submitted: {
    label: "На проверке",
    icon: Clock,
    className: "bg-primary/10 text-primary border-primary/20",
  },
  revision_requested: {
    label: "На доработку",
    icon: AlertTriangle,
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  completed: {
    label: "Пройдено",
    icon: CheckCircle2,
    className: "bg-primary/15 text-primary border-primary/30",
  },
};

interface LessonStatusBadgeProps {
  status: LessonStatus;
  className?: string;
  compact?: boolean;
}

export function LessonStatusBadge({ status, className = "", compact = false }: LessonStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.not_started;
  const Icon = config.icon;

  if (compact) {
    return <Icon className={`h-4 w-4 ${status === "completed" ? "text-primary" : status === "revision_requested" ? "text-destructive" : status === "submitted" ? "text-primary" : status === "in_progress" ? "text-accent-foreground" : "text-muted-foreground"}`} />;
  }

  return (
    <Badge variant="outline" className={`gap-1 font-medium ${config.className} ${className}`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}

export function getLessonStatusLabel(status: LessonStatus): string {
  return STATUS_CONFIG[status]?.label ?? "Не начато";
}
