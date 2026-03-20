import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // 1. Verify JWT and get user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: claimsData, error: claimsError } = await userClient.auth.getUser(token);
    if (claimsError || !claimsData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.user.id;

    // 2. Check admin role using service role client (bypasses RLS)
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: roleRow } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleRow) {
      return new Response(JSON.stringify({ error: "Forbidden: admin role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Aggregate analytics using service role
    const supabase = adminClient;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    const { count: totalUsers } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true });

    const { data: recentActivity } = await supabase
      .from("user_activity")
      .select("user_id, event_type, entity_type, entity_id, created_at, metadata")
      .gte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: false });

    const activities = recentActivity ?? [];

    const activeToday = new Set(
      activities.filter((a) => a.created_at.slice(0, 10) === todayStr).map((a) => a.user_id)
    ).size;

    const activeWeek = new Set(
      activities.filter((a) => new Date(a.created_at) >= weekAgo).map((a) => a.user_id)
    ).size;

    const { count: totalCompleted } = await supabase
      .from("user_activity")
      .select("*", { count: "exact", head: true })
      .eq("event_type", "lesson_completed");

    // Activity by day (30 days)
    const dayMap = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo);
      d.setDate(d.getDate() + i);
      dayMap.set(d.toISOString().slice(0, 10), 0);
    }
    activities.forEach((a) => {
      const day = a.created_at.slice(0, 10);
      if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
    });
    const activityByDay = Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));

    // Completions by day
    const completionDayMap = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo);
      d.setDate(d.getDate() + i);
      completionDayMap.set(d.toISOString().slice(0, 10), 0);
    }
    activities
      .filter((a) => a.event_type === "lesson_completed")
      .forEach((a) => {
        const day = a.created_at.slice(0, 10);
        if (completionDayMap.has(day)) completionDayMap.set(day, (completionDayMap.get(day) ?? 0) + 1);
      });
    const completionsByDay = Array.from(completionDayMap.entries()).map(([date, count]) => ({ date, count }));

    // Popular sections
    const sectionCounts: Record<string, number> = {};
    activities
      .filter((a) => a.entity_type === "section")
      .forEach((a) => {
        const id = a.entity_id ?? "unknown";
        sectionCounts[id] = (sectionCounts[id] ?? 0) + 1;
      });
    const popularSections = Object.entries(sectionCounts)
      .map(([section_id, views]) => ({ section_id, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    // Popular lessons
    const lessonCounts: Record<string, number> = {};
    activities
      .filter((a) => a.entity_type === "lesson" && a.event_type === "lesson_opened")
      .forEach((a) => {
        const id = a.entity_id ?? "unknown";
        lessonCounts[id] = (lessonCounts[id] ?? 0) + 1;
      });
    const popularLessonIds = Object.entries(lessonCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const lessonIds = popularLessonIds.map(([id]) => id);
    const { data: lessonRows } = lessonIds.length > 0
      ? await supabase.from("lessons").select("id, title, section_number").in("id", lessonIds)
      : { data: [] };
    const lessonMap = new Map((lessonRows ?? []).map((l) => [l.id, l]));
    const popularLessons = popularLessonIds.map(([id, views]) => ({
      lesson_id: id,
      title: lessonMap.get(id)?.title ?? "Неизвестный",
      section_number: lessonMap.get(id)?.section_number ?? 0,
      views,
    }));

    // Top users
    const { data: allCompletions } = await supabase
      .from("user_activity")
      .select("user_id, created_at")
      .eq("event_type", "lesson_completed")
      .order("created_at", { ascending: false });

    const allUserCompletions: Record<string, string[]> = {};
    (allCompletions ?? []).forEach((a) => {
      if (!allUserCompletions[a.user_id]) allUserCompletions[a.user_id] = [];
      allUserCompletions[a.user_id].push(a.created_at);
    });

    const calcStreak = (dates: string[]): number => {
      const days = new Set(dates.map((d) => d.slice(0, 10)));
      const today = now.toISOString().slice(0, 10);
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().slice(0, 10);
      let streak = 0;
      let checkDate = days.has(today) ? new Date(now) : days.has(yesterdayStr) ? yesterday : null;
      if (checkDate) {
        while (days.has(checkDate.toISOString().slice(0, 10))) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        }
      }
      return streak;
    };

    const topUserIds = Object.entries(allUserCompletions)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 10)
      .map(([id]) => id);

    const { data: profileRows } = topUserIds.length > 0
      ? await supabase.from("profiles").select("id, display_name").in("id", topUserIds)
      : { data: [] };
    const profileMap = new Map((profileRows ?? []).map((p) => [p.id, p.display_name]));

    const { data: allActivityDates } = topUserIds.length > 0
      ? await supabase
          .from("user_activity")
          .select("user_id, created_at")
          .in("user_id", topUserIds)
          .order("created_at", { ascending: false })
      : { data: [] };

    const userAllDates: Record<string, string[]> = {};
    (allActivityDates ?? []).forEach((a) => {
      if (!userAllDates[a.user_id]) userAllDates[a.user_id] = [];
      userAllDates[a.user_id].push(a.created_at);
    });

    const topUsers = topUserIds.map((id) => ({
      user_id: id,
      display_name: profileMap.get(id) || "Без имени",
      completed: allUserCompletions[id]?.length ?? 0,
      streak: calcStreak(userAllDates[id] ?? []),
    }));

    return new Response(
      JSON.stringify({
        totalUsers: totalUsers ?? 0,
        activeToday,
        activeWeek,
        totalCompleted: totalCompleted ?? 0,
        activityByDay,
        completionsByDay,
        popularSections,
        popularLessons,
        topUsers,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
