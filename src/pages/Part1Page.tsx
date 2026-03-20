import { Link } from "react-router-dom";
import { PageWrapper } from "@/components/PageWrapper";
import { useLessons } from "@/hooks/useLessons";
import { useProgress } from "@/hooks/useProgress";
import { useState } from "react";
import { FileText, Video, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LessonStatusBadge, type LessonStatus } from "@/components/LessonStatusBadge";

type Filter = "all" | "completed" | "in_progress" | "not_started";

const Part1Page = () => {
  const { data: allLessons, isLoading } = useLessons();
  const { getLessonStatus, completedCount } = useProgress();
  const [filter, setFilter] = useState<Filter>("all");

  const part1Lessons = allLessons?.filter((l) => l.section_number >= 1 && l.section_number <= 12) ?? [];
  const lessonIds = part1Lessons.map((l) => l.id);
  const done = completedCount(lessonIds);
  const total = lessonIds.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const filtered = part1Lessons.filter((l) => {
    const status = getLessonStatus(l.id);
    if (filter === "completed") return status === "completed";
    if (filter === "in_progress") return status !== "not_started" && status !== "completed";
    if (filter === "not_started") return status === "not_started";
    return true;
  });

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "Все" },
    { key: "not_started", label: "Не начато" },
    { key: "in_progress", label: "В процессе" },
    { key: "completed", label: "Пройдено" },
  ];

  return (
    <PageWrapper className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center gap-3 mb-2">
        <Layers className="h-8 w-8 text-primary" />
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">1 Часть</h1>
      </div>
      <p className="text-muted-foreground mb-4">Задания 1–12 профильного ЕГЭ по математике</p>

      {total > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Пройдено: {done} / {total}</span>
            <span>{pct}%</span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {filters.map((f) => (
          <Button key={f.key} size="sm" variant={filter === f.key ? "default" : "outline"} onClick={() => setFilter(f.key)}>
            {f.label}
          </Button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-muted-foreground py-8 text-center">Загрузка...</p>}

      <div className="space-y-2">
        {!isLoading && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground py-8 text-center">
            {total === 0 ? "Уроки ещё не добавлены" : "Нет уроков с выбранным фильтром"}
          </p>
        )}
        {filtered.map((lesson) => {
          const status = getLessonStatus(lesson.id);
          const borderClass = status === "completed"
            ? "border-primary/20 bg-primary/5"
            : status === "revision_requested"
            ? "border-destructive/20 bg-destructive/5"
            : status === "submitted"
            ? "border-primary/10 bg-primary/5"
            : status === "in_progress"
            ? "border-accent bg-accent/5"
            : "border-border bg-card";

          return (
            <div
              key={lesson.id}
              className={`flex items-start gap-3 rounded-lg border p-4 card-hover ${borderClass}`}
            >
              <div className="mt-0.5 shrink-0">
                <LessonStatusBadge status={status} compact />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link to={`/lesson/${lesson.id}`} className="font-medium text-foreground hover:text-primary transition-colors">
                    <span className="text-muted-foreground mr-1">№{lesson.section_number}.</span>
                    {lesson.title}
                  </Link>
                  <LessonStatusBadge status={status} />
                </div>
                <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{lesson.description}</p>
                <div className="flex gap-3 mt-2">
                  {lesson.pdf_path && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><FileText className="h-3 w-3" /> PDF</span>}
                  {lesson.video_url && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Video className="h-3 w-3" /> Видео</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </PageWrapper>
  );
};

export default Part1Page;
