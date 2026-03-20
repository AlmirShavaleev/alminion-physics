import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  CheckCircle2,
  TrendingUp,
  ArrowLeft,
  BookOpen,
  Flame,
  Eye,
  ShieldAlert,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";

interface AnalyticsData {
  totalUsers: number;
  activeToday: number;
  activeWeek: number;
  totalCompleted: number;
  activityByDay: { date: string; count: number }[];
  completionsByDay: { date: string; count: number }[];
  popularSections: { section_id: string; views: number }[];
  popularLessons: { lesson_id: string; title: string; section_number: number; views: number }[];
  topUsers: { user_id: string; display_name: string; completed: number; streak: number }[];
}

const SECTION_COLORS: Record<string, string> = {
  "13": "hsl(210, 80%, 55%)",
  "14": "hsl(160, 60%, 42%)",
  "15": "hsl(30, 90%, 52%)",
  "16": "hsl(280, 60%, 55%)",
  "17": "hsl(340, 70%, 52%)",
  "18": "hsl(190, 70%, 45%)",
  "19": "hsl(0, 70%, 55%)",
};

const AdminAnalyticsPage = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;

        if (!token) {
          navigate("/auth");
          return;
        }

        const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
        const res = await fetch(
          `https://${projectId}.supabase.co/functions/v1/admin-analytics`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
            },
          }
        );

        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (res.status === 401) {
          navigate("/auth");
          return;
        }
        if (!res.ok) throw new Error("Failed to load analytics");

        const json = await res.json();
        setData(json);
      } catch {
        setError("Ошибка загрузки данных");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [navigate]);

  if (forbidden) {
    return (
      <div className="max-w-sm mx-auto py-20 px-4 text-center">
        <ShieldAlert className="h-10 w-10 text-destructive mx-auto mb-3" />
        <h1 className="text-xl font-bold text-foreground">Доступ запрещён</h1>
        <p className="text-sm text-muted-foreground mt-2">У вас нет прав администратора для просмотра аналитики.</p>
        <Link to="/course">
          <Button variant="outline" className="mt-6">На главную</Button>
        </Link>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">
        {error ? error : "Загрузка аналитики..."}
      </div>
    );
  }

  const chartActivity = data.activityByDay.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
  }));

  const chartCompletions = data.completionsByDay.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
  }));

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Аналитика платформы</h1>
          <p className="text-sm text-muted-foreground mt-1">Агрегированная статистика</p>
        </div>
        <Link to="/admin">
          <Button variant="outline" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Управление уроками
          </Button>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<Users className="h-4 w-4" />} label="Всего пользователей" value={data.totalUsers} accent="text-primary" />
        <StatCard icon={<UserCheck className="h-4 w-4" />} label="Активны сегодня" value={data.activeToday} accent="text-green-500" />
        <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Активны за 7 дней" value={data.activeWeek} accent="text-blue-500" />
        <StatCard icon={<CheckCircle2 className="h-4 w-4" />} label="Уроков завершено" value={data.totalCompleted} accent="text-orange-500" />
      </div>

      {/* Activity chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Активность пользователей (30 дней)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartActivity}>
                <defs>
                  <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval={4} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={28} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", fontSize: "12px" }} formatter={(v: number) => [`${v} событий`, "Активность"]} />
                <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fill="url(#actGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Completions chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            Завершения уроков по дням
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartCompletions} barCategoryGap="15%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval={4} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={24} />
                <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", fontSize: "12px" }} formatter={(v: number) => [`${v}`, "Завершено"]} />
                <Bar dataKey="count" fill="hsl(160, 60%, 42%)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Popular + Top users row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Popular lessons */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Eye className="h-4 w-4 text-muted-foreground" />
              Популярные уроки
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.popularLessons.length > 0 ? (
              <div className="space-y-2">
                {data.popularLessons.map((lesson, i) => (
                  <div key={lesson.lesson_id} className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground font-mono w-5">{i + 1}.</span>
                    <span
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[9px] font-bold text-primary-foreground"
                      style={{ background: SECTION_COLORS[String(lesson.section_number)] || "hsl(var(--primary))" }}
                    >
                      {lesson.section_number}
                    </span>
                    <span className="text-sm text-foreground truncate flex-1">{lesson.title}</span>
                    <span className="text-xs text-muted-foreground">{lesson.views} просм.</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState label="Нет данных о просмотрах" />
            )}
          </CardContent>
        </Card>

        {/* Popular sections */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              Популярные разделы
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.popularSections.length > 0 ? (
              <div className="space-y-3">
                {data.popularSections.map((section) => {
                  const maxViews = data.popularSections[0]?.views || 1;
                  const pct = Math.round((section.views / maxViews) * 100);
                  return (
                    <div key={section.section_id}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[9px] font-bold text-primary-foreground"
                            style={{ background: SECTION_COLORS[section.section_id] || "hsl(var(--primary))" }}
                          >
                            {section.section_id}
                          </span>
                          <span className="text-sm text-foreground">Раздел {section.section_id}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{section.views} просм.</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: SECTION_COLORS[section.section_id] || "hsl(var(--primary))" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState label="Нет данных о разделах" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top users table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            Топ пользователей
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.topUsers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 pr-4 text-muted-foreground font-medium">#</th>
                    <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Пользователь</th>
                    <th className="text-right py-2 pr-4 text-muted-foreground font-medium">Завершено</th>
                    <th className="text-right py-2 text-muted-foreground font-medium">Streak</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topUsers.map((user, i) => (
                    <tr key={user.user_id} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-4 text-muted-foreground">{i + 1}</td>
                      <td className="py-2.5 pr-4 text-foreground font-medium">{user.display_name}</td>
                      <td className="py-2.5 pr-4 text-right">
                        <span className="inline-flex items-center gap-1 text-primary">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {user.completed}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="inline-flex items-center gap-1 text-orange-500">
                          <Flame className="h-3.5 w-3.5" /> {user.streak}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState label="Нет данных о пользователях" />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className={`flex items-center gap-1.5 mb-2 ${accent || "text-muted-foreground"}`}>
          {icon}
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
        <span className="text-2xl font-bold text-foreground">{value}</span>
      </CardContent>
    </Card>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground text-sm">
      <BookOpen className="h-8 w-8 mb-2 opacity-30" />
      <p>{label}</p>
    </div>
  );
}

export default AdminAnalyticsPage;
