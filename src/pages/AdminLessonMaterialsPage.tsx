import { useState, useMemo } from "react";
import { useLessons, getStorageUrl } from "@/hooks/useLessons";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { SECTIONS } from "@/data/sections";
import { Navigate, Link } from "react-router-dom";
import { Lock, Check, X, Search, ExternalLink, Table2, Video, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type FilterType =
  | "all"
  | "missing"
  | "no_pdf"
  | "no_worksheet"
  | "no_hw"
  | "no_solutions"
  | "no_video";

const FILTERS: { value: FilterType; label: string }[] = [
  { value: "all", label: "Все уроки" },
  { value: "missing", label: "Только с пропусками" },
  { value: "no_video", label: "Без видео" },
  { value: "no_pdf", label: "Без конспекта" },
  { value: "no_worksheet", label: "Без рабочего листа" },
  { value: "no_hw", label: "Без домашнего задания" },
  { value: "no_solutions", label: "Без решения ДЗ" },
];

function FileCell({ path }: { path: string | null }) {
  if (!path) {
    return (
      <span className="inline-flex items-center gap-1 text-destructive text-xs">
        <X className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Отсутствует</span>
      </span>
    );
  }

  const url = getStorageUrl(path);
  const fileName = path.split("/").pop() ?? path;

  return (
    <a
      href={url ?? "#"}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline max-w-[140px]"
      title={fileName}
    >
      <Check className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate hidden sm:inline">{fileName}</span>
      <ExternalLink className="h-3 w-3 shrink-0 hidden sm:block" />
    </a>
  );
}

function getStatus(lesson: {
  video_url: string | null;
  pdf_path: string | null;
  worksheet_path: string | null;
  worksheet_hw_path: string | null;
  solutions_hw_path: string | null;
}) {
  const fields = [
    lesson.video_url,
    lesson.pdf_path,
    lesson.worksheet_path,
    lesson.worksheet_hw_path,
    lesson.solutions_hw_path,
  ];
  const filled = fields.filter(Boolean).length;
  if (filled === fields.length) return "full" as const;
  if (filled > 0) return "partial" as const;
  return "empty" as const;
}

const STATUS_CONFIG = {
  full: { label: "Полностью заполнен", variant: "default" as const, className: "bg-emerald-600 hover:bg-emerald-600 text-white" },
  partial: { label: "Частично заполнен", variant: "secondary" as const, className: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  empty: { label: "Есть пропуски", variant: "destructive" as const, className: "" },
};

type SortKey = "sort_order" | "title";
type SortDir = "asc" | "desc";

const AdminLessonMaterialsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const { canManageContent, isLoading: roleLoading } = useUserRole();

  if (authLoading || roleLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">
        Загрузка...
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  if (!canManageContent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <Lock className="h-10 w-10 text-muted-foreground opacity-40" />
        <p className="text-lg font-medium text-foreground">Доступ запрещён</p>
        <p className="text-sm text-muted-foreground">
          Эта страница доступна только администраторам и редакторам
        </p>
        <Link to="/course">
          <Button variant="outline">На главную</Button>
        </Link>
      </div>
    );
  }

  return <MaterialsTable />;
};

function MaterialsTable() {
  const { data: allLessons = [], isLoading } = useLessons();
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("sort_order");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const filtered = useMemo(() => {
    let list = allLessons;

    // search
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((l) => l.title.toLowerCase().includes(q));
    }

    // filter
    switch (filter) {
      case "missing":
        list = list.filter((l) => getStatus(l) !== "full");
        break;
      case "no_pdf":
        list = list.filter((l) => !l.pdf_path);
        break;
      case "no_worksheet":
        list = list.filter((l) => !l.worksheet_path);
        break;
      case "no_hw":
        list = list.filter((l) => !l.worksheet_hw_path);
        break;
      case "no_solutions":
        list = list.filter((l) => !l.solutions_hw_path);
        break;
      case "no_video":
        list = list.filter((l) => !l.video_url);
        break;
    }

    // sort
    list = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "sort_order") {
        cmp = a.section_number - b.section_number || a.sort_order - b.sort_order;
      } else {
        cmp = a.title.localeCompare(b.title, "ru");
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [allLessons, filter, search, sortKey, sortDir]);

  const totalCount = allLessons.length;
  const missingCount = allLessons.filter((l) => getStatus(l) !== "full").length;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const stickyColClass = "sticky bg-card z-20";

  return (
    <div className="py-8 px-4 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Table2 className="h-6 w-6 text-primary" />
          Таблица уроков
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Обзор материалов по каждому уроку
        </p>
      </div>

      {/* Counters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <Badge variant="secondary" className="text-sm px-3 py-1">
          Всего уроков: {totalCount}
        </Badge>
        <Badge
          variant={missingCount > 0 ? "destructive" : "default"}
          className={`text-sm px-3 py-1 ${missingCount === 0 ? "bg-emerald-600 hover:bg-emerald-600 text-white" : ""}`}
        >
          С пропусками: {missingCount}
        </Badge>
      </div>

      {/* Filters & search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Поиск по названию..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
          <SelectTrigger className="w-full sm:w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Загрузка...</p>
      ) : (
        <div
          className="rounded-lg border border-border bg-card overflow-auto"
          style={{ maxHeight: "calc(100vh - 280px)" }}
        >
          <table className="w-full text-sm" style={{ minWidth: 1200 }}>
            <thead className="sticky top-0 z-30 bg-card border-b border-border">
              <tr>
                <th
                  className={`${stickyColClass} left-0 h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer select-none whitespace-nowrap w-[60px]`}
                  onClick={() => toggleSort("sort_order")}
                >
                  №{" "}
                  {sortKey === "sort_order" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th
                  className={`${stickyColClass} left-[60px] h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer select-none whitespace-nowrap min-w-[220px] border-r border-border`}
                  onClick={() => toggleSort("title")}
                >
                  Название урока{" "}
                  {sortKey === "title" && (sortDir === "asc" ? "↑" : "↓")}
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap w-[80px]">Видео</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap min-w-[140px]">Конспект</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap min-w-[140px]">Рабочий лист</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap min-w-[160px]">Домашнее задание</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap min-w-[140px]">Решение ДЗ</th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground whitespace-nowrap min-w-[160px]">Статус</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted-foreground py-8">
                    Ничего не найдено
                  </td>
                </tr>
              ) : (
                filtered.map((lesson) => {
                  const status = getStatus(lesson);
                  const cfg = STATUS_CONFIG[status];
                  return (
                    <tr key={lesson.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className={`${stickyColClass} left-0 p-4 align-middle font-mono text-xs text-muted-foreground`}>
                        {lesson.section_number}.{lesson.sort_order}
                      </td>
                      <td className={`${stickyColClass} left-[60px] p-4 align-middle border-r border-border`}>
                        <Link
                          to={`/lesson/${lesson.id}`}
                          className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {lesson.title}
                        </Link>
                      </td>
                      <td className="p-4 align-middle">
                        {lesson.video_url ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                            <Video className="h-3.5 w-3.5" />
                            Есть
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-destructive text-xs">
                            <VideoOff className="h-3.5 w-3.5" />
                            Нет
                          </span>
                        )}
                      </td>
                      <td className="p-4 align-middle">
                        <FileCell path={lesson.pdf_path} />
                      </td>
                      <td className="p-4 align-middle">
                        <FileCell path={lesson.worksheet_path} />
                      </td>
                      <td className="p-4 align-middle">
                        <FileCell path={lesson.worksheet_hw_path} />
                      </td>
                      <td className="p-4 align-middle">
                        <FileCell path={lesson.solutions_hw_path} />
                      </td>
                      <td className="p-4 align-middle">
                        <Badge
                          variant={cfg.variant}
                          className={`text-[11px] whitespace-nowrap ${cfg.className}`}
                        >
                          {cfg.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminLessonMaterialsPage;
