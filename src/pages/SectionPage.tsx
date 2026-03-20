import { useParams, Link } from "react-router-dom";
import { PageWrapper } from "@/components/PageWrapper";
import { useLessons } from "@/hooks/useLessons";
import { useProgress } from "@/hooks/useProgress";
import { useActivity } from "@/hooks/useActivity";
import { getSectionMeta, SECTION_18_SUBTOPICS } from "@/data/sections";
import { useState, useEffect } from "react";
import { FileText, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { LessonStatusBadge, type LessonStatus } from "@/components/LessonStatusBadge";

type Filter = "all" | "completed" | "in_progress" | "not_started";

const SectionPage = () => {
  const { number } = useParams<{ number: string }>();
  const sectionNum = number ? parseInt(number) : undefined;
  const section = sectionNum ? getSectionMeta(sectionNum) : undefined;
  const { data: lessons, isLoading } = useLessons(sectionNum);
  const { getLessonStatus, completedCount } = useProgress();
  const { track } = useActivity();
  const [filter, setFilter] = useState<Filter>("all");
  const [activeSubtopic, setActiveSubtopic] = useState("functions");

  useEffect(() => {
    if (sectionNum) {
      track({ eventType: "section_opened", entityType: "section", entityId: String(sectionNum) });
    }
  }, [sectionNum]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!section) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">Раздел не найден</p>
      </div>
    );
  }

  const lessonIds = lessons?.map((l) => l.id) ?? [];
  const done = completedCount(lessonIds);
  const total = lessonIds.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const applyStatusFilter = (list: typeof lessons) =>
    (list ?? []).filter((l) => {
      const status = getLessonStatus(l.id);
      if (filter === "completed") return status === "completed";
      if (filter === "in_progress") return status !== "not_started" && status !== "completed";
      if (filter === "not_started") return status === "not_started";
      return true;
    });

  const isSection18 = sectionNum === 18;

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "Все" },
    { key: "not_started", label: "Не начато" },
    { key: "in_progress", label: "В процессе" },
    { key: "completed", label: "Пройдено" },
  ];

  const renderLessonList = (lessonList: typeof lessons) => {
    const filtered = applyStatusFilter(lessonList);
    return (
      <div className="space-y-2">
        {!isLoading && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground py-8 text-center">
            {(lessonList ?? []).length === 0 ? "Уроки ещё не добавлены" : "Нет уроков с выбранным фильтром"}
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
    );
  };

  return (
    <PageWrapper className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center gap-3 mb-2">
        <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-primary-foreground ${section.colorClass}`}>
          {section.number}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{section.title}</h1>
      </div>

      {total > 0 && (
        <div className="mt-4 mb-6">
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

      {isSection18 ? (
        <Tabs value={activeSubtopic} onValueChange={setActiveSubtopic}>
          <TabsList className="w-full mb-4">
            {SECTION_18_SUBTOPICS.map((st) => (
              <TabsTrigger key={st.key} value={st.key} className="flex-1">
                {st.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {SECTION_18_SUBTOPICS.map((st) => (
            <TabsContent key={st.key} value={st.key}>
              {renderLessonList(
                (lessons ?? []).filter((l) => (l.subtopic || "functions") === st.key)
              )}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        renderLessonList(lessons)
      )}
    </PageWrapper>
  );
};

export default SectionPage;
