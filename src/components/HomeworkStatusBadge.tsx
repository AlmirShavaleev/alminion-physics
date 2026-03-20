import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react";

const STATUS_CONFIG: Record<string, { label: string; icon: typeof Clock; className: string }> = {
  submitted: {
    label: "На проверке",
    icon: Clock,
    className: "bg-muted text-muted-foreground border-border",
  },
  approved: {
    label: "Принято",
    icon: CheckCircle2,
    className: "bg-primary/10 text-primary border-primary/20",
  },
  revision_requested: {
    label: "На доработку",
    icon: AlertTriangle,
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

interface HomeworkStatusBadgeProps {
  status: string;
  className?: string;
}

export function HomeworkStatusBadge({ status, className = "" }: HomeworkStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.submitted;
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={`gap-1 font-medium ${config.className} ${className}`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}
