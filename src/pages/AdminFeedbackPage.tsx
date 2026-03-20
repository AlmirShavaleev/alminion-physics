import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { PageWrapper } from "@/components/PageWrapper";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Search, ExternalLink, Image } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "new", label: "Новое", variant: "default" as const },
  { value: "in_progress", label: "В работе", variant: "secondary" as const },
  { value: "fixed", label: "Исправлено", variant: "outline" as const },
];

const TYPE_LABELS: Record<string, string> = {
  bug: "Ошибка на сайте",
  lesson: "Проблема с уроком",
  suggestion: "Предложение",
  other: "Другое",
};

type FeedbackRow = {
  id: string;
  created_at: string;
  user_id: string | null;
  name: string;
  email: string;
  type: string;
  message: string;
  page_url: string;
  screenshot_url: string | null;
  status: string;
};

export default function AdminFeedbackPage() {
  const { user } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useUserRole();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<FeedbackRow | null>(null);
  const queryClient = useQueryClient();

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["feedback-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feedback_reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as FeedbackRow[];
    },
    enabled: !!user && isAdmin,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("feedback_reports")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["feedback-reports"] }),
  });

  if (roleLoading) return null;
  if (!isAdmin) return <Navigate to="/course" replace />;

  const filtered = reports.filter((r) => {
    const matchesSearch =
      !search ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.message.toLowerCase().includes(search.toLowerCase()) ||
      r.page_url.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusBadge = (status: string) => {
    const opt = STATUS_OPTIONS.find((s) => s.value === status);
    return (
      <Badge variant={opt?.variant || "default"}>
        {opt?.label || status}
      </Badge>
    );
  };

  return (
    <PageWrapper>
      <h1 className="text-2xl font-bold mb-4">Обратная связь</h1>
      <div className="space-y-4">
        {/* Counters */}
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span>Всего: <strong className="text-foreground">{reports.length}</strong></span>
          <span>Новых: <strong className="text-foreground">{reports.filter((r) => r.status === "new").length}</strong></span>
          <span>В работе: <strong className="text-foreground">{reports.filter((r) => r.status === "in_progress").length}</strong></span>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Поиск..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {isLoading ? (
          <p className="text-muted-foreground">Загрузка...</p>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32">Дата</TableHead>
                  <TableHead>Имя</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Страница</TableHead>
                  <TableHead className="max-w-xs">Сообщение</TableHead>
                  <TableHead className="w-28">Статус</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      Нет сообщений
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((r) => (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelected(r)}
                    >
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(r.created_at), "dd MMM yyyy HH:mm", { locale: ru })}
                      </TableCell>
                      <TableCell className="font-medium">{r.name || "—"}</TableCell>
                      <TableCell className="text-sm">{TYPE_LABELS[r.type] || r.type}</TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{r.page_url}</TableCell>
                      <TableCell className="max-w-xs truncate text-sm">{r.message}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Сообщение от {selected.name || "Аноним"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <span className="text-muted-foreground">Email:</span>{" "}
                    <span>{selected.email || "—"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Дата:</span>{" "}
                    <span>{format(new Date(selected.created_at), "dd MMM yyyy HH:mm", { locale: ru })}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Тип:</span>{" "}
                    <span>{TYPE_LABELS[selected.type] || selected.type}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-muted-foreground">Страница:</span>{" "}
                    <code className="text-xs">{selected.page_url}</code>
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground">Сообщение:</span>
                  <p className="mt-1 whitespace-pre-wrap rounded-md border bg-muted/30 p-3">
                    {selected.message}
                  </p>
                </div>

                {selected.screenshot_url && (
                  <div>
                    <span className="text-muted-foreground">Скриншот:</span>
                    <a
                      href={selected.screenshot_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 flex items-center gap-1 text-primary underline"
                    >
                      <Image className="h-4 w-4" /> Открыть изображение
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">Статус:</span>
                  <Select
                    value={selected.status}
                    onValueChange={(val) => {
                      updateStatus.mutate({ id: selected.id, status: val });
                      setSelected({ ...selected, status: val });
                    }}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageWrapper>
  );
}
