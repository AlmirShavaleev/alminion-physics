import { useState } from "react";
import { Bell, CheckCircle, AlertCircle, ExternalLink } from "lucide-react";
import { useNotifications, useMarkNotificationsRead, type Notification } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "только что";
  if (mins < 60) return `${mins} мин назад`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} д назад`;
  return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function NotificationIcon({ type, status }: { type: string; status?: string }) {
  if (type === "homework_checked") {
    if (status === "approved") return <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />;
    return <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />;
  }
  return <Bell className="h-4 w-4 text-muted-foreground shrink-0" />;
}

function NotificationItem({
  notification,
  onClick,
}: {
  notification: Notification;
  onClick: () => void;
}) {
  const meta = notification.metadata as Record<string, string> | null;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 flex items-start gap-2.5 hover:bg-accent/50 transition-colors border-b border-border last:border-0 ${
        !notification.is_read ? "bg-primary/5" : ""
      }`}
    >
      <NotificationIcon type={notification.type} status={meta?.status} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm leading-tight ${!notification.is_read ? "font-medium text-foreground" : "text-muted-foreground"}`}>
          {notification.title}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
          {notification.message}
        </p>
        <p className="text-[10px] text-muted-foreground/70 mt-1">
          {timeAgo(notification.created_at)}
        </p>
      </div>
      {notification.type === "homework_checked" && (
        <ExternalLink className="h-3 w-3 text-muted-foreground/50 shrink-0 mt-1" />
      )}
    </button>
  );
}

export function NotificationBell() {
  const { user } = useAuth();
  const { data: notifications, unreadCount } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen && unreadCount > 0) {
      // Mark all as read when opening
      markRead.mutate(undefined);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    setOpen(false);
    const meta = notification.metadata as Record<string, string> | null;

    if (notification.type === "homework_checked" && meta?.lesson_id) {
      navigate(`/lesson/${meta.lesson_id}`);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative h-8 w-8 p-0">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" sideOffset={8}>
        <div className="px-3 py-2.5 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Уведомления</h3>
          {unreadCount > 0 && (
            <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
              {unreadCount} новых
            </span>
          )}
        </div>

        {!notifications || notifications.length === 0 ? (
          <div className="py-8 text-center">
            <Bell className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">Уведомлений пока нет</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[360px]">
            {notifications.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                onClick={() => handleNotificationClick(n)}
              />
            ))}
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
}
