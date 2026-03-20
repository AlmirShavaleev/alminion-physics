import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMemo } from "react";

interface ActivityRow {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export function useActivityData() {
  const { user } = useAuth();

  const { data: activities, isLoading } = useQuery({
    queryKey: ["user_activity", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_activity")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(500);
      return (data ?? []) as ActivityRow[];
    },
  });

  const analytics = useMemo(() => {
    const rows = activities ?? [];
    const now = new Date();

    // Weekly completed count
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weeklyCompleted = rows.filter(
      (r) => r.event_type === "lesson_completed" && new Date(r.created_at) >= weekAgo
    ).length;

    // Last activity timestamp
    const lastActivityAt = rows.length > 0 ? rows[0].created_at : null;

    // Activity heatmap: last 30 days, count events per day
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    const dayMap = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo);
      d.setDate(d.getDate() + i);
      dayMap.set(d.toISOString().slice(0, 10), 0);
    }
    rows.forEach((r) => {
      const day = r.created_at.slice(0, 10);
      if (dayMap.has(day)) {
        dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
      }
    });
    const chartData = Array.from(dayMap.entries()).map(([date, count]) => ({
      date,
      label: new Date(date).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
      count,
    }));

    // Recent actions (last 10, deduplicated display)
    const recentActions = rows.slice(0, 10);

    // Streak: consecutive days with activity ending today or yesterday
    const today = now.toISOString().slice(0, 10);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    const activeDays = new Set<string>();
    rows.forEach((r) => activeDays.add(r.created_at.slice(0, 10)));

    let streak = 0;
    let checkDate = activeDays.has(today) ? new Date(now) : activeDays.has(yesterdayStr) ? yesterday : null;
    if (checkDate) {
      while (true) {
        const ds = checkDate.toISOString().slice(0, 10);
        if (activeDays.has(ds)) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    return {
      weeklyCompleted,
      lastActivityAt,
      chartData,
      recentActions,
      streak,
      totalEvents: rows.length,
    };
  }, [activities]);

  return { ...analytics, isLoading };
}
