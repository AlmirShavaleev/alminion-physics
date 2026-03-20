import { useAuth } from "@/hooks/useAuth";
import { PageWrapper } from "@/components/PageWrapper";
import { motion } from "framer-motion";
import { useProgress } from "@/hooks/useProgress";
import { useLessons } from "@/hooks/useLessons";
import { useActivityData } from "@/hooks/useActivityData";
import { useAllHomeworkSubmissions } from "@/hooks/useHomework";
import { SECTIONS } from "@/data/sections";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link, Navigate } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FolderOpen,
  ArrowRight,
  TrendingUp,
  Play,
  Flame,
  CalendarDays,
  Eye,
  Zap,
  FileText,
} from "lucide-react";
import { HomeworkStatusBadge } from "@/components/HomeworkStatusBadge";
import { TeacherFeedback } from "@/components/TeacherFeedback";
import { WeeklyBreakthroughCard } from "@/components/WeeklyBreakthroughCard";
import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const SECTION_COLORS: Record<number, string> = {
  13: "hsl(210, 80%, 55%)",
  14: "hsl(160, 60%, 42%)",
  15: "hsl(30, 90%, 52%)",
  16: "hsl(280, 60%, 55%)",
  17: "hsl(340, 70%, 52%)",
  18: "hsl(190, 70%, 45%)",
  19: "hsl(0, 70%, 55%)",
};

const EVENT_LABELS: Record<string, { label: string; icon: typeof Eye }> = {
  lesson_opened: { label: "Открыт урок", icon: Eye },
  lesson_started: { label: "Начат урок", icon: Play },
  lesson_completed: { label: "Завершён урок", icon: CheckCircle2 },
  section_opened: { label: "Открыт раздел", icon: FolderOpen },
  test_started: { label: "Начат тест", icon: Play },
  test_completed: { label: "Завершён тест", icon: CheckCircle2 },
  task_solved: { label: "Решена задача", icon: Zap },
};

const DashboardPage = () => {
  const { user, loading, displayName } = useAuth();
  const { completedCount, progress } = useProgress();
  const { data: allLessons } = useLessons();
  const activity = useActivityData();
  const { data: homeworkSubmissions } = useAllHomeworkSubmissions();

  const stats = useMemo(() => {
    if (!allLessons) return null;

    const totalLessons = allLessons.length;
    const totalDone = Object.values(progress).filter((s) => s === "completed").length;
    const pct = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;
    const remaining = totalLessons - totalDone;

    const sectionsData = SECTIONS.map((section) => {
      const sectionLessons = allLessons.filter((l) => l.section_number === section.number);
      const ids = sectionLessons.map((l) => l.id);
      const done = completedCount(ids);
      const total = ids.length;
      const secPct = total > 0 ? Math.round((done / total) * 100) : 0;
      return { ...section, done, total, secPct, started: done > 0 };
    });

    const startedSections = sectionsData.filter((s) => s.started).length;
    const bestSection = sectionsData.filter((s) => s.started).sort((a, b) => b.secPct - a.secPct)[0] || null;

    const continueLesson = (() => {
      if (bestSection) {
        const sectionLessons = allLessons
          .filter((l) => l.section_number === bestSection.number)
          .sort((a, b) => a.sort_order - b.sort_order);
        const next = sectionLessons.find((l) => progress[l.id] !== "completed");
        if (next) return next;
      }
      const sorted = [...allLessons].sort((a, b) => a.section_number - b.section_number || a.sort_order - b.sort_order);
      return sorted.find((l) => progress[l.id] !== "completed") || null;
    })();

    const donutData = sectionsData
      .filter((s) => s.total > 0)
      .map((s) => ({ name: s.title, value: s.done, total: s.total, number: s.number }));

    return { totalLessons, totalDone, pct, remaining, startedSections, bestSection, continueLesson, sectionsData, donutData };
  }, [allLessons, progress, completedCount]);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">Загрузка...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!stats) return <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">Загрузка данных...</div>;

  const greeting = displayName || user.email?.split("@")[0] || "Ученик";

  const lastActivityLabel = activity.lastActivityAt
    ? formatRelative(activity.lastActivityAt)
    : "—";

  return (
    <PageWrapper className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <h1 className="text-2xl font-bold text-foreground">Привет, {greeting} 👋</h1>
        <p className="text-sm text-muted-foreground mt-1">Твой прогресс подготовки к ЕГЭ</p>
      </motion.div>

      {/* Stats grid — 6 cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          <StatCard icon={<CheckCircle2 className="h-4 w-4" />} label="Пройдено" value={stats.totalDone} sub={`из ${stats.totalLessons}`} accent="text-primary" />,
          <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Прогресс" value={`${stats.pct}%`} accent="text-primary" />,
          <StatCard icon={<FolderOpen className="h-4 w-4" />} label="Разделов" value={stats.startedSections} sub={`из ${SECTIONS.length}`} accent="text-muted-foreground" />,
          <StatCard icon={<Clock className="h-4 w-4" />} label="Осталось" value={stats.remaining} sub="уроков" accent="text-muted-foreground" />,
          <StatCard icon={<Flame className="h-4 w-4" />} label="За неделю" value={activity.weeklyCompleted} sub="завершено" accent="text-orange-500" />,
          <StatCard icon={<CalendarDays className="h-4 w-4" />} label="Streak" value={activity.streak} sub={activity.streak === 1 ? "день" : activity.streak >= 2 && activity.streak <= 4 ? "дня" : "дней"} accent="text-orange-500" />,
        ].map((card, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 + i * 0.06 }}>
            {card}
          </motion.div>
        ))}
      </div>

      {/* Weekly breakthrough */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.45 }}>
        <WeeklyBreakthroughCard studentName={greeting} topicsCount={5} userTopicsCount={activity.weeklyCompleted} targetTopicsCount={5} />
      </motion.div>

      {/* Activity chart (30 days) */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.5 }}>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Активность за 30 дней
            </CardTitle>
            <span className="text-xs text-muted-foreground">Последняя: {lastActivityLabel}</span>
          </div>
        </CardHeader>
        <CardContent>
          {activity.totalEvents > 0 ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activity.chartData} barCategoryGap="15%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    interval={4}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    width={24}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [`${value} событий`, "Активность"]}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-36 text-muted-foreground text-sm">
              <TrendingUp className="h-8 w-8 mb-2 opacity-30" />
              <p>Пока нет данных об активности</p>
              <p className="text-xs">Начните проходить уроки</p>
            </div>
          )}
        </CardContent>
      </Card>
      </motion.div>

      {/* Progress + Donut row */}
      <motion.div className="grid gap-4 md:grid-cols-5" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.6 }}>
        <Card className="md:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              Общий прогресс
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-muted-foreground mb-1.5">
                <span>{stats.totalDone} из {stats.totalLessons} уроков</span>
                <span className="font-medium text-foreground">{stats.pct}%</span>
              </div>
              <Progress value={stats.pct} className="h-2.5" />
            </div>

            {stats.bestSection && (
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground mb-1">Лучший раздел</p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold text-primary-foreground" style={{ background: SECTION_COLORS[stats.bestSection.number] }}>{stats.bestSection.number}</span>
                  <span className="text-sm font-medium text-foreground">{stats.bestSection.title}</span>
                  <span className="ml-auto text-sm font-semibold text-primary">{stats.bestSection.secPct}%</span>
                </div>
              </div>
            )}

            {stats.continueLesson && (
              <Link to={`/lesson/${stats.continueLesson.id}`}>
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex items-center gap-3 hover:bg-primary/10 transition-colors">
                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Play className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">Продолжить обучение</p>
                    <p className="text-sm font-medium text-foreground truncate">{stats.continueLesson.title}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-primary shrink-0" />
                </div>
              </Link>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">По разделам</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.totalDone > 0 ? (
              <div className="flex flex-col items-center">
                <div className="h-40 w-40 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={stats.donutData.filter((d) => d.value > 0)} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3} strokeWidth={0}>
                        {stats.donutData.filter((d) => d.value > 0).map((entry) => (
                          <Cell key={entry.number} fill={SECTION_COLORS[entry.number]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number, name: string) => [`${value} ур.`, name]} contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-foreground">{stats.totalDone}</span>
                    <span className="text-[10px] text-muted-foreground">уроков</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-3 w-full">
                  {stats.donutData.filter((d) => d.value > 0).map((d) => (
                    <div key={d.number} className="flex items-center gap-1.5 text-xs">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ background: SECTION_COLORS[d.number] }} />
                      <span className="text-muted-foreground truncate">{d.name}</span>
                      <span className="ml-auto font-medium text-foreground">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-muted-foreground text-sm">
                <BookOpen className="h-8 w-8 mb-2 opacity-40" />
                <p>Пока нет данных</p>
                <p className="text-xs">Начните проходить уроки</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Sections progress */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.7 }}>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Разделы ЕГЭ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {stats.sectionsData.map((section) => (
            <Link key={section.number} to={`/section/${section.number}`} className="flex items-center gap-3 group">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[11px] font-bold text-primary-foreground" style={{ background: SECTION_COLORS[section.number] }}>{section.number}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{section.title}</span>
                  <span className="text-xs text-muted-foreground ml-2">{section.done}/{section.total}</span>
                </div>
                <Progress value={section.secPct} className="h-1.5" />
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </Link>
          ))}
        </CardContent>
      </Card>
      </motion.div>
      {/* Homework submissions */}
      {homeworkSubmissions && homeworkSubmissions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Мои домашние задания
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {homeworkSubmissions.map((hw) => {
                const lesson = allLessons?.find((l) => l.id === hw.lesson_id);
                const timeLabel = formatRelative(hw.submitted_at);
                return (
                  <Link key={hw.id} to={`/lesson/${hw.lesson_id}`}>
                    <div className="rounded-lg p-2.5 -mx-2.5 hover:bg-muted/60 transition-colors">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground truncate">{lesson?.title || "Урок"}</p>
                          <p className="text-xs text-muted-foreground truncate">{hw.original_filename}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <HomeworkStatusBadge status={hw.status} />
                          <p className="text-[11px] text-muted-foreground">{timeLabel}</p>
                        </div>
                      </div>
                      {hw.teacher_comment && (
                        <div className="mt-2 ml-7">
                          <TeacherFeedback comment={hw.teacher_comment} />
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent activity feed from user_activity */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Последние действия
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activity.recentActions.length > 0 ? (
            <div className="space-y-1">
              {activity.recentActions.map((action) => {
                const evt = EVENT_LABELS[action.event_type] || { label: action.event_type, icon: Eye };
                const Icon = evt.icon;
                const entityId = action.entity_id;
                const isLesson = action.entity_type === "lesson" && entityId;
                const isSection = action.entity_type === "section" && entityId;
                const timeLabel = formatRelative(action.created_at);

                const content = (
                  <div className="flex items-center gap-3 rounded-lg p-2.5 -mx-2.5 hover:bg-muted/60 transition-colors">
                    <Icon className={`h-4 w-4 shrink-0 ${action.event_type.includes("completed") ? "text-primary" : "text-muted-foreground"}`} />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-foreground">{evt.label}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground shrink-0">{timeLabel}</span>
                  </div>
                );

                if (isLesson) return <Link key={action.id} to={`/lesson/${entityId}`}>{content}</Link>;
                if (isSection) return <Link key={action.id} to={`/section/${entityId}`}>{content}</Link>;
                return <div key={action.id}>{content}</div>;
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground text-sm">
              <Clock className="h-8 w-8 mb-2 opacity-30" />
              <p>Нет записей об активности</p>
              <p className="text-xs">Откройте урок, чтобы начать</p>
            </div>
          )}
        </CardContent>
      </Card>
    </PageWrapper>
  );
};

function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "только что";
  if (diffMin < 60) return `${diffMin} мин назад`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ч назад`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "вчера";
  if (diffDays < 7) return `${diffDays} дн назад`;
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function StatCard({ icon, label, value, sub, accent }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; accent?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className={`flex items-center gap-1.5 mb-2 ${accent || "text-muted-foreground"}`}>
          {icon}
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-foreground">{value}</span>
          {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export default DashboardPage;
