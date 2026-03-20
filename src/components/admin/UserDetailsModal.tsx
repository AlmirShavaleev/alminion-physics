import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  User, Mail, Shield, ShieldCheck, Calendar, Clock, BookOpen,
  ClipboardList, Activity, Trash2, AlertTriangle, CheckCircle2, XCircle, FileText,
  Ban, ShieldOff,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const ROLE_CONFIG: Record<string, { label: string; variant: "destructive" | "default" | "secondary" | "outline" }> = {
  admin: { label: "Администратор", variant: "destructive" },
  editor: { label: "Редактор", variant: "default" },
  moderator: { label: "Модератор", variant: "outline" },
  user: { label: "Ученик", variant: "secondary" },
};

const EVENT_LABELS: Record<string, string> = {
  lesson_opened: "Открыл урок",
  lesson_completed: "Завершил урок",
  section_opened: "Открыл раздел",
  homework_submitted: "Отправил ДЗ",
};

const HW_STATUS_CONFIG: Record<string, { label: string; variant: "secondary" | "default" | "destructive" | "outline" }> = {
  submitted: { label: "На проверке", variant: "secondary" },
  approved: { label: "Принято", variant: "default" },
  revision_requested: { label: "На доработку", variant: "destructive" },
};

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("ru-RU", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

interface UserDetailsModalProps {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserDetailsModal({ userId, open, onOpenChange }: UserDetailsModalProps) {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [newRole, setNewRole] = useState<string | null>(null);
  const [roleConfirmOpen, setRoleConfirmOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState<string | null>(null);

  const { data: detail, isLoading } = useQuery({
    queryKey: ["admin-user-detail", userId],
    enabled: !!userId && open,
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await supabase.functions.invoke("admin-users", {
        body: { action: "detail", user_id: userId },
      });
      if (res.error) throw res.error;
      return res.data;
    },
  });

  async function invokeAdmin(body: Record<string, unknown>) {
    const res = await supabase.functions.invoke("admin-users", { body });
    if (res.error) {
      // Try to extract the real error message from the response data
      const msg = res.data?.error || res.error?.message || "Неизвестная ошибка";
      throw new Error(msg);
    }
    if (res.data?.error) {
      throw new Error(res.data.error);
    }
    return res.data;
  }

  const changeRole = useMutation({
    mutationFn: async (role: string) => {
      await invokeAdmin({ action: "change_role", user_id: userId, role });
    },
    onSuccess: () => {
      toast.success("Роль пользователя обновлена");
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      setNewRole(null);
    },
    onError: (e: Error) => toast.error(`Ошибка смены роли: ${e.message}`),
  });

  const deleteUser = useMutation({
    mutationFn: async () => {
      await invokeAdmin({ action: "delete_user", user_id: userId });
    },
    onSuccess: () => {
      toast.success("Пользователь удалён");
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(`Ошибка удаления: ${e.message}`),
  });

  const toggleBlock = useMutation({
    mutationFn: async (status: string) => {
      await invokeAdmin({ action: "set_account_status", user_id: userId, status });
    },
    onSuccess: (_data, status) => {
      toast.success(status === "blocked" ? "Пользователь заблокирован" : "Пользователь разблокирован");
      queryClient.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
    },
    onError: (e: Error) => toast.error(`Ошибка смены статуса: ${e.message}`),
  });

  const roleConfig = ROLE_CONFIG[detail?.role ?? "user"] ?? ROLE_CONFIG.user;
  const completedLessons = detail?.progress?.filter((p: any) => p.completed)?.length ?? 0;
  const totalProgress = detail?.progress?.length ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-muted-foreground" />
            {isLoading ? <Skeleton className="h-6 w-48" /> : detail?.display_name}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 py-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        ) : detail ? (
          <Tabs defaultValue="info" className="mt-2">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="info">Профиль</TabsTrigger>
              <TabsTrigger value="progress">Прогресс</TabsTrigger>
              <TabsTrigger value="homework">ДЗ</TabsTrigger>
              <TabsTrigger value="actions">Действия</TabsTrigger>
            </TabsList>

            {/* === INFO TAB === */}
            <TabsContent value="info" className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoRow icon={User} label="Имя" value={detail.display_name} />
                <InfoRow icon={Mail} label="Email" value={detail.email} />
                <InfoRow icon={Shield} label="Роль">
                  <Badge variant={roleConfig.variant}>{roleConfig.label}</Badge>
                </InfoRow>
                <InfoRow icon={Ban} label="Статус аккаунта">
                  {detail.account_status === "blocked" ? (
                    <Badge variant="destructive">Заблокирован</Badge>
                  ) : (
                    <Badge variant="default">Активен</Badge>
                  )}
                </InfoRow>
                <InfoRow icon={Calendar} label="Регистрация" value={formatDate(detail.created_at)} />
                <InfoRow icon={Clock} label="Последний вход" value={formatDateTime(detail.last_sign_in_at)} />
                <InfoRow icon={Activity} label="ID" value={detail.id} mono />
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold mb-3 text-foreground">Активность</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <StatCard label="Уроков пройдено" value={completedLessons} />
                  <StatCard label="Уроков начато" value={totalProgress} />
                  <StatCard label="ДЗ отправлено" value={detail.homework?.length ?? 0} />
                  <StatCard label="ДЗ проверено" value={detail.homework?.filter((h: any) => h.status !== "submitted").length ?? 0} />
                </div>
              </div>

              {detail.recent_activity?.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold mb-3 text-foreground">Последние действия</h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {detail.recent_activity.map((a: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-xs py-1.5 px-2 rounded bg-muted/50">
                        <span className="text-foreground">{EVENT_LABELS[a.event_type] ?? a.event_type}</span>
                        <span className="text-muted-foreground">{formatDateTime(a.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* === PROGRESS TAB === */}
            <TabsContent value="progress" className="space-y-4 mt-4">
              <h4 className="text-sm font-semibold text-foreground">Прогресс по разделам</h4>
              {detail.section_progress?.length > 0 ? (
                <div className="space-y-3">
                  {detail.section_progress.map((s: any) => (
                    <div key={s.section_number} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-foreground">Раздел {s.section_number}</span>
                        <span className="text-muted-foreground text-xs">
                          {s.completed_lessons}/{s.total_lessons} ({s.percentage}%)
                        </span>
                      </div>
                      <Progress value={s.percentage} className="h-2" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Нет данных о прогрессе</p>
              )}

              {detail.progress?.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold mb-2 text-foreground">Уроки</h4>
                  <div className="space-y-1 max-h-64 overflow-y-auto">
                    {detail.progress.map((p: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-xs py-1.5 px-2 rounded bg-muted/50">
                        <span className="text-foreground flex items-center gap-1.5">
                          {p.completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                          §{p.section_number} — {p.lesson_title}
                        </span>
                        <Badge variant={p.completed ? "default" : "secondary"} className="text-[10px]">
                          {p.completed ? "Пройден" : p.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* === HOMEWORK TAB === */}
            <TabsContent value="homework" className="space-y-3 mt-4">
              {detail.homework?.length > 0 ? (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {detail.homework.map((h: any) => {
                    const statusConf = HW_STATUS_CONFIG[h.status] ?? { label: h.status, variant: "outline" as const };
                    return (
                      <div key={h.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{h.lesson_title}</p>
                          <p className="text-xs text-muted-foreground">{formatDateTime(h.submitted_at)}</p>
                          {h.teacher_comment && (
                            <p className="text-xs text-muted-foreground mt-1 italic">"{h.teacher_comment}"</p>
                          )}
                        </div>
                        <Badge variant={statusConf.variant} className="shrink-0 ml-2">{statusConf.label}</Badge>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-4 text-center">Нет домашних заданий</p>
              )}
            </TabsContent>

            {/* === ACTIONS TAB === */}
            <TabsContent value="actions" className="space-y-6 mt-4">
              {/* Block/Unblock */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-foreground">Статус аккаунта</h4>
                {detail.account_status === "blocked" ? (
                  <div className="flex items-center gap-3">
                    <Badge variant="destructive" className="text-sm px-3 py-1">Заблокирован</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={toggleBlock.isPending}
                      onClick={() => toggleBlock.mutate("active")}
                    >
                      <ShieldOff className="h-4 w-4 mr-1" />
                      {toggleBlock.isPending ? "Разблокировка..." : "Разблокировать"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Badge variant="default" className="text-sm px-3 py-1">Активен</Badge>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={toggleBlock.isPending}
                      onClick={() => {
                        if (confirm(`Заблокировать пользователя "${detail.display_name}"? Он не сможет входить в аккаунт.`)) {
                          toggleBlock.mutate("blocked");
                        }
                      }}
                    >
                      <Ban className="h-4 w-4 mr-1" />
                      {toggleBlock.isPending ? "Блокировка..." : "Заблокировать"}
                    </Button>
                  </div>
                )}
              </div>

              {/* Change role */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Изменить роль
                </h4>
                {detail.role === "admin" ? (
                  <p className="text-sm text-muted-foreground">Роль администратора нельзя изменить</p>
                ) : currentUser?.id === detail.id ? (
                  <p className="text-sm text-muted-foreground">Нельзя изменить роль самому себе</p>
                ) : (
                  <div className="flex items-center gap-3">
                    <Badge variant={roleConfig.variant} className="text-sm px-3 py-1">{roleConfig.label}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={changeRole.isPending}
                      onClick={() => {
                        const target = detail.role === "editor" ? "user" : "editor";
                        setPendingRole(target);
                        setRoleConfirmOpen(true);
                      }}
                    >
                      <Shield className="h-4 w-4 mr-1" />
                      {detail.role === "editor" ? "Сделать учеником" : "Сделать редактором"}
                    </Button>
                  </div>
                )}
              </div>

              <AlertDialog open={roleConfirmOpen} onOpenChange={setRoleConfirmOpen}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Изменить роль пользователя?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Изменить роль пользователя «{detail.display_name}» с{" "}
                      <strong>{ROLE_CONFIG[detail.role]?.label ?? detail.role}</strong> на{" "}
                      <strong>{ROLE_CONFIG[pendingRole ?? ""]?.label ?? pendingRole}</strong>?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Отмена</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        if (pendingRole) changeRole.mutate(pendingRole);
                        setRoleConfirmOpen(false);
                      }}
                    >
                      Подтвердить
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Separator />

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-destructive flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" /> Опасная зона
                </h4>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={deleteUser.isPending}
                  onClick={() => {
                    if (confirm(`Вы уверены, что хотите удалить пользователя "${detail.display_name}"? Это действие необратимо.`)) {
                      deleteUser.mutate();
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {deleteUser.isPending ? "Удаление..." : "Удалить пользователя"}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({ icon: Icon, label, value, mono, children }: {
  icon: any; label: string; value?: string; mono?: boolean; children?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 p-2 rounded-lg bg-muted/30">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        {children ?? (
          <p className={`text-sm font-medium text-foreground truncate ${mono ? "font-mono text-xs" : ""}`}>
            {value || "—"}
          </p>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center p-3 rounded-lg border bg-card">
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}
