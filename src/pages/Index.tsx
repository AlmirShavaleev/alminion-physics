import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useProgress } from "@/hooks/useProgress";
import { useLessons } from "@/hooks/useLessons";
import { SECTIONS } from "@/data/sections";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

const Index = () => {
  const { completedCount, progress } = useProgress();
  const { data: allLessons } = useLessons();

  const totalDone = Object.values(progress).filter((s) => s === "completed").length;
  const totalLessons = allLessons?.length ?? 0;

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6">
      <div className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
          Подготовка к ЕГЭ по математике
        </h1>
        <p className="text-muted-foreground text-lg">
          Бесплатная база знаний — теория, конспекты и видеоразборы по каждому заданию профильного уровня.
        </p>
      </div>

      {totalDone > 0 && totalLessons > 0 && (
        <div className="mb-8 p-4 rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">
              Общий прогресс: {totalDone} / {totalLessons}
            </span>
          </div>
          <Progress value={Math.round((totalDone / totalLessons) * 100)} className="h-2" />
        </div>
      )}

      {/* Part 1 */}
      <div className="mb-4">
        <Link
          to="/part1"
          className="group flex items-center gap-4 rounded-xl border border-border bg-card p-5 hover:border-primary/30 hover:shadow-sm transition-all"
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-primary-foreground bg-primary">
            1
          </span>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-foreground group-hover:text-primary transition-colors">
              1 Часть — Задания 1–12
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Базовые задания профильного ЕГЭ</p>
          </div>
          <ArrowRight className="h-4 w-4 mt-1 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>
      </div>

      {/* Part 2 */}
      <h2 className="text-xl font-semibold text-foreground mb-3">2 Часть — Задания 13–19</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.filter((s) => s.group === "part2").map((section) => {
          const sectionLessons = allLessons?.filter((l) => l.section_number === section.number) ?? [];
          const ids = sectionLessons.map((l) => l.id);
          const done = completedCount(ids);
          const total = ids.length;

          return (
            <Link
              key={section.number}
              to={`/section/${section.number}`}
              className="group flex items-start gap-4 rounded-xl border border-border bg-card p-5 hover:border-primary/30 hover:shadow-sm transition-all"
            >
              <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-primary-foreground ${section.colorClass}`}>
                {section.number}
              </span>
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                  {section.title}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {total > 0 ? `${done} / ${total} уроков` : "Нет уроков"}
                </p>
                {done > 0 && total > 0 && (
                  <Progress value={Math.round((done / total) * 100)} className="h-1 mt-2" />
                )}
              </div>
              <ArrowRight className="h-4 w-4 mt-1 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default Index;
