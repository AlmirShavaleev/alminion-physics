import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, Loader2, FileText, CheckCircle, AlertCircle, Clock, Lock, MessageSquare, Save } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";

type Submission = {
  id: string;
  user_id: string;
  lesson_id: string;
  file_path: string;
  original_filename: string;
  submitted_at: string;
  status: string;
  created_at: string;
  teacher_comment: string | null;
};

type LessonInfo = {
  id: string;
  title: string;
  section_number: number;
};

type ProfileInfo = {
  id: string;
  display_name: string;
};

const STATUS_OPTIONS = [
  { value: "submitted", label: "Отправлено", icon: Clock, variant: "secondary" as const },
  { value: "approved", label: "Принято", icon: CheckCircle, variant: "default" as const },
  { value: "revision_requested", label: "На доработку", icon: AlertCircle, variant: "destructive" as const },
];

function getStatusInfo(status: string) {
  return STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
}

function useAdminHomework() {
  return useQuery({
    queryKey: ["admin-homework"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("homework_submissions")
        .select("*")
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return data as Submission[];
    },
  });
}

function useLessonsMap() {
  return useQuery({
    queryKey: ["lessons-map"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lessons").select("id, title, section_number");
      if (error) throw error;
      const map: Record<string, LessonInfo> = {};
      (data as LessonInfo[]).forEach((l) => (map[l.id] = l));
      return map;
    },
  });
}

function useProfilesMap(userIds: string[]) {
  return useQuery({
    queryKey: ["profiles-map", userIds.sort().join(",")],
    queryFn: async () => {
      if (userIds.length === 0) return {} as Record<string, ProfileInfo>;
      const { data, error } = await supabase.from("profiles").select("id, display_name").in("id", userIds);
      if (error) throw error;
      const map: Record<string, ProfileInfo> = {};
      (data as ProfileInfo[]).forEach((p) => (map[p.id] = p));
      return map;
    },
    enabled: userIds.length > 0,
  });
}

function useUpdateSubmission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, teacher_comment }: { id: string; status?: string; teacher_comment?: string | null }) => {
      const update: Record<string, unknown> = {};
      if (status !== undefined) update.status = status;
      if (teacher_comment !== undefined) update.teacher_comment = teacher_comment;
      const { error } = await supabase
        .from("homework_submissions")
        .update(update)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Сохранено");
      queryClient.invalidateQueries({ queryKey: ["admin-homework"] });
      queryClient.invalidateQueries({ queryKey: ["homework-submission"] });
      queryClient.invalidateQueries({ queryKey: ["homework-submissions-all"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

async function downloadHomeworkPdf(submissionId: string, filename?: string) {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) {
      toast.error("Необходимо авторизоваться");
      return;
    }

    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    const url = `https://${projectId}.supabase.co/functions/v1/homework-pdf?id=${encodeURIComponent(submissionId)}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const text = await res.text();
      toast.error(`Ошибка ${res.status}`, { description: text });
      return;
    }

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename || "homework.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  } catch (err: any) {
    toast.error(`Ошибка: ${err?.message || "Попробуйте ещё раз."}`);
  }
}

// Access control moved to useUserRole hook

export default function AdminHomeworkPage() {
  const { user, loading: authLoading } = useAuth();
  const { canManageContent, isLoading: roleLoading } = useUserRole();
  const { data: submissions, isLoading } = useAdminHomework();
  const { data: lessonsMap } = useLessonsMap();
  const userIds = [...new Set(submissions?.map((s) => s.user_id) ?? [])];
  const { data: profilesMap } = useProfilesMap(userIds);
  const updateSubmission = useUpdateSubmission();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [comments, setComments] = useState<Record<string, string>>({});

  if (authLoading || roleLoading) {
    return <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">Загрузка...</div>;
  }

  if (!user) return <Navigate to="/auth" replace />;

  if (!canManageContent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <Lock className="h-10 w-10 text-muted-foreground opacity-40" />
        <p className="text-lg font-medium text-foreground">Доступ запрещён</p>
        <p className="text-sm text-muted-foreground">Эта страница доступна только администраторам и редакторам</p>
        <Link to="/course"><Button variant="outline">На главную</Button></Link>
      </div>
    );
  }

  const filtered = submissions?.filter(
    (s) => filterStatus === "all" || s.status === filterStatus
  ) ?? [];

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin/lessons">
          <Button variant="ghost" size="sm" className="gap-1">
            <ArrowLeft className="h-4 w-4" /> Назад
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Домашние задания</h1>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Все статусы" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? "работа" : "работ"}
        </span>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Загрузка...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Нет отправленных работ</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ученик</TableHead>
                <TableHead>Урок</TableHead>
                <TableHead>Файл</TableHead>
                <TableHead>Дата</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Комментарий</TableHead>
                <TableHead className="w-[100px]">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((sub) => {
                const lesson = lessonsMap?.[sub.lesson_id];
                const profile = profilesMap?.[sub.user_id];
                const statusInfo = getStatusInfo(sub.status);

                return (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium">
                      {profile?.display_name || sub.user_id.slice(0, 8)}
                    </TableCell>
                    <TableCell>
                      {lesson ? (
                        <Link to={`/lesson/${lesson.id}`} className="text-primary hover:underline">
                          {lesson.title}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate text-sm text-muted-foreground">
                      {sub.original_filename}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {new Date(sub.submitted_at).toLocaleString("ru-RU", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={sub.status}
                        onValueChange={(val) => {
                          const comment = (comments[sub.id] ?? sub.teacher_comment ?? "").trim();
                          if (val === "revision_requested" && !comment) {
                            toast.error("Укажите комментарий перед отправкой на доработку");
                            return;
                          }
                          updateSubmission.mutate({ id: sub.id, status: val, teacher_comment: comment || undefined });
                        }}
                      >
                        <SelectTrigger className="w-[160px] h-8 text-xs">
                          <Badge variant={statusInfo.variant} className="gap-1">
                            <statusInfo.icon className="h-3 w-3" />
                            {statusInfo.label}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              <span className="flex items-center gap-1.5">
                                <opt.icon className="h-3 w-3" /> {opt.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="min-w-[200px]">
                      <div className="flex gap-1.5">
                        <Textarea
                          placeholder="Комментарий учителя..."
                          className="text-xs min-h-[60px] resize-y"
                          value={comments[sub.id] ?? sub.teacher_comment ?? ""}
                          onChange={(e) => setComments((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                        />
                        {comments[sub.id] !== undefined && comments[sub.id] !== (sub.teacher_comment ?? "") && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2 shrink-0 self-end"
                            onClick={() => updateSubmission.mutate({ id: sub.id, teacher_comment: comments[sub.id] })}
                          >
                            <Save className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 h-8"
                        onClick={() => downloadHomeworkPdf(sub.id, sub.original_filename)}
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
