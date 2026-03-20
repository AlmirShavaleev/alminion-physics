import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function verifyAdmin(req: Request) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized");

  const token = authHeader.replace("Bearer ", "");
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data, error } = await userClient.auth.getUser(token);
  if (error || !data?.user) throw new Error("Unauthorized");

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: roleRow } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (!roleRow) throw new Error("Forbidden");

  return { adminClient, userId: data.user.id };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { adminClient, userId: callerUserId } = await verifyAdmin(req);
    const body = await req.json().catch(() => ({}));
    const action = body.action || "list";

    // ===== LIST USERS =====
    if (action === "list") {
      // Fetch auth users for email + last_sign_in
      const { data: authData } = await adminClient.auth.admin.listUsers({ perPage: 1000 });
      const authUsers = authData?.users ?? [];

      const authMap = new Map(
        authUsers.map((u) => [u.id, { email: u.email ?? "", last_sign_in_at: u.last_sign_in_at ?? null, created_at: u.created_at }])
      );

      // Fetch profiles
      const { data: profiles } = await adminClient
        .from("profiles")
        .select("id, display_name, created_at, status");

      // Fetch roles
      const { data: roles } = await adminClient
        .from("user_roles")
        .select("user_id, role");

      const roleMap = new Map<string, string>();
      (roles ?? []).forEach((r) => roleMap.set(r.user_id, r.role));

      // Aggregate progress stats
      const { data: progressRows } = await adminClient
        .from("user_progress")
        .select("user_id, lesson_id, completed, status");

      const progressByUser = new Map<string, { completed: number; started: number; sections: Set<string> }>();
      // We need lesson -> section mapping
      const { data: lessonRows } = await adminClient
        .from("lessons")
        .select("id, section_number");
      const lessonSectionMap = new Map((lessonRows ?? []).map((l) => [l.id, l.section_number]));

      (progressRows ?? []).forEach((p) => {
        if (!progressByUser.has(p.user_id)) {
          progressByUser.set(p.user_id, { completed: 0, started: 0, sections: new Set() });
        }
        const stats = progressByUser.get(p.user_id)!;
        stats.started++;
        if (p.completed) stats.completed++;
        const sec = lessonSectionMap.get(p.lesson_id);
        if (sec !== undefined) stats.sections.add(String(sec));
      });

      // Aggregate homework stats
      const { data: hwRows } = await adminClient
        .from("homework_submissions")
        .select("user_id, status");

      const hwByUser = new Map<string, { submitted: number; checked: number }>();
      (hwRows ?? []).forEach((h) => {
        if (!hwByUser.has(h.user_id)) hwByUser.set(h.user_id, { submitted: 0, checked: 0 });
        const stats = hwByUser.get(h.user_id)!;
        stats.submitted++;
        if (h.status === "approved" || h.status === "revision_requested") stats.checked++;
      });

      // Last activity
      const { data: lastActivityRows } = await adminClient
        .from("user_activity")
        .select("user_id, created_at")
        .order("created_at", { ascending: false });

      const lastActivityMap = new Map<string, string>();
      (lastActivityRows ?? []).forEach((a) => {
        if (!lastActivityMap.has(a.user_id)) lastActivityMap.set(a.user_id, a.created_at);
      });

      // Build result
      const users = (profiles ?? []).map((p) => {
        const auth = authMap.get(p.id);
        const progress = progressByUser.get(p.id);
        const hw = hwByUser.get(p.id);
        const lastActivity = lastActivityMap.get(p.id) ?? null;
        const lastLogin = auth?.last_sign_in_at ?? null;

        // Determine active/inactive: active if any activity, login, or registration in last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const lastActivityDate = lastActivity ? new Date(lastActivity) : null;
        const lastLoginDate = lastLogin ? new Date(lastLogin) : null;
        const createdDate = p.created_at ? new Date(p.created_at) : null;
        const isActive =
          (lastActivityDate && lastActivityDate >= thirtyDaysAgo) ||
          (lastLoginDate && lastLoginDate >= thirtyDaysAgo) ||
          (createdDate && createdDate >= thirtyDaysAgo) ||
          false;

        return {
          id: p.id,
          display_name: p.display_name || "Без имени",
          email: auth?.email ?? "—",
          role: roleMap.get(p.id) ?? "user",
          account_status: (p as any).status ?? "active",
          created_at: p.created_at,
          last_sign_in_at: lastLogin,
          last_activity_at: lastActivity,
          lessons_completed: progress?.completed ?? 0,
          lessons_started: progress?.started ?? 0,
          sections_started: progress?.sections.size ?? 0,
          hw_submitted: hw?.submitted ?? 0,
          hw_checked: hw?.checked ?? 0,
          is_active: isActive,
        };
      });

      return new Response(JSON.stringify({ users }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ===== USER DETAIL =====
    if (action === "detail") {
      const targetUserId = body.user_id;
      if (!targetUserId) throw new Error("user_id required");

      // Auth info
      const { data: authUser } = await adminClient.auth.admin.getUserById(targetUserId);

      // Profile
      const { data: profile } = await adminClient
        .from("profiles")
        .select("*")
        .eq("id", targetUserId)
        .single();

      // Role
      const { data: roleRows } = await adminClient
        .from("user_roles")
        .select("role")
        .eq("user_id", targetUserId);

      // Progress with lesson info
      const { data: progressRows } = await adminClient
        .from("user_progress")
        .select("lesson_id, status, completed, completed_at")
        .eq("user_id", targetUserId);

      const lessonIds = (progressRows ?? []).map((p) => p.lesson_id);
      const { data: lessonRows } = lessonIds.length > 0
        ? await adminClient.from("lessons").select("id, title, section_number").in("id", lessonIds)
        : { data: [] };
      const lessonMap = new Map((lessonRows ?? []).map((l) => [l.id, l]));

      // All lessons for section completion calc
      const { data: allLessons } = await adminClient.from("lessons").select("id, section_number");

      // Homework
      const { data: hwRows } = await adminClient
        .from("homework_submissions")
        .select("id, lesson_id, status, submitted_at, teacher_comment, original_filename")
        .eq("user_id", targetUserId)
        .order("submitted_at", { ascending: false });

      const hwLessonIds = (hwRows ?? []).map((h) => h.lesson_id);
      const { data: hwLessonRows } = hwLessonIds.length > 0
        ? await adminClient.from("lessons").select("id, title").in("id", hwLessonIds)
        : { data: [] };
      const hwLessonMap = new Map((hwLessonRows ?? []).map((l) => [l.id, l.title]));

      // Activity (last 20)
      const { data: activityRows } = await adminClient
        .from("user_activity")
        .select("event_type, entity_type, entity_id, created_at")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false })
        .limit(20);

      // Section progress calculation
      const sectionLessonCounts = new Map<number, number>();
      (allLessons ?? []).forEach((l) => {
        sectionLessonCounts.set(l.section_number, (sectionLessonCounts.get(l.section_number) ?? 0) + 1);
      });

      const sectionCompletedCounts = new Map<number, number>();
      (progressRows ?? []).filter((p) => p.completed).forEach((p) => {
        const sec = lessonMap.get(p.lesson_id)?.section_number;
        if (sec !== undefined) {
          sectionCompletedCounts.set(sec, (sectionCompletedCounts.get(sec) ?? 0) + 1);
        }
      });

      const sectionProgress = Array.from(sectionLessonCounts.entries()).map(([sec, total]) => ({
        section_number: sec,
        total_lessons: total,
        completed_lessons: sectionCompletedCounts.get(sec) ?? 0,
        percentage: Math.round(((sectionCompletedCounts.get(sec) ?? 0) / total) * 100),
      })).sort((a, b) => a.section_number - b.section_number);

      return new Response(JSON.stringify({
        id: targetUserId,
        display_name: profile?.display_name ?? "Без имени",
        email: authUser?.user?.email ?? "—",
        role: (roleRows ?? [])[0]?.role ?? "user",
        account_status: (profile as any)?.status ?? "active",
        created_at: profile?.created_at ?? authUser?.user?.created_at,
        last_sign_in_at: authUser?.user?.last_sign_in_at ?? null,
        progress: (progressRows ?? []).map((p) => ({
          ...p,
          lesson_title: lessonMap.get(p.lesson_id)?.title ?? "—",
          section_number: lessonMap.get(p.lesson_id)?.section_number ?? 0,
        })),
        section_progress: sectionProgress,
        homework: (hwRows ?? []).map((h) => ({
          ...h,
          lesson_title: hwLessonMap.get(h.lesson_id) ?? "—",
        })),
        recent_activity: activityRows ?? [],
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ===== ADMIN ACTIONS =====
    if (action === "change_role") {
      const { user_id: targetId, role: newRole } = body;
      if (!targetId || !newRole) throw new Error("user_id and role required");
      if (!["editor", "user"].includes(newRole)) throw new Error("Можно назначить только роль editor или user");

      // Prevent self-role change
      if (targetId === callerUserId) throw new Error("Нельзя изменить роль самому себе");

      // Prevent changing admin's role
      const { data: targetRoleRow } = await adminClient
        .from("user_roles")
        .select("role")
        .eq("user_id", targetId)
        .maybeSingle();
      if (targetRoleRow?.role === "admin") throw new Error("Нельзя изменить роль администратора");

      if (newRole === "user") {
        const { error } = await adminClient.from("user_roles").delete().eq("user_id", targetId);
        if (error) throw new Error(`Failed to remove role: ${error.message}`);
      } else {
        const { data: existing } = await adminClient
          .from("user_roles")
          .select("id")
          .eq("user_id", targetId)
          .maybeSingle();

        if (existing) {
          const { error } = await adminClient.from("user_roles").update({ role: newRole }).eq("user_id", targetId);
          if (error) throw new Error(`Failed to update role: ${error.message}`);
        } else {
          const { error } = await adminClient.from("user_roles").insert({ user_id: targetId, role: newRole });
          if (error) throw new Error(`Failed to insert role: ${error.message}`);
        }
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_user") {
      const { user_id: targetId } = body;
      if (!targetId) throw new Error("user_id required");
      const { error } = await adminClient.auth.admin.deleteUser(targetId);
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "set_account_status") {
      const { user_id: targetId, status: newStatus } = body;
      if (!targetId || !newStatus) throw new Error("user_id and status required");
      if (!["active", "blocked"].includes(newStatus)) throw new Error("Invalid status");

      const { error } = await adminClient
        .from("profiles")
        .update({ status: newStatus })
        .eq("id", targetId);
      if (error) throw error;

      // If blocking, also ban the user in auth to invalidate sessions
      if (newStatus === "blocked") {
        await adminClient.auth.admin.updateUserById(targetId, { ban_duration: "876600h" });
      } else {
        // Unban
        await adminClient.auth.admin.updateUserById(targetId, { ban_duration: "none" });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const status = err.message === "Unauthorized" ? 401 : err.message === "Forbidden" ? 403 : 500;
    return new Response(JSON.stringify({ error: err.message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
