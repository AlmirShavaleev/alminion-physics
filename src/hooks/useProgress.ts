import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { LessonStatus } from "@/components/LessonStatusBadge";

const STORAGE_KEY = "ege-progress";

type ProgressMap = Record<string, LessonStatus>;

function getLocalProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    // Migrate old boolean format
    const result: ProgressMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === true) result[key] = "completed";
      else if (typeof value === "string") result[key] = value as LessonStatus;
    }
    return result;
  } catch {
    return {};
  }
}

function saveLocalProgress(progress: ProgressMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function useProgress() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<ProgressMap>(getLocalProgress);

  // Load progress from DB when user logs in
  useEffect(() => {
    if (!user) {
      setProgress(getLocalProgress());
      return;
    }

    const loadFromDb = async () => {
      const { data } = await supabase
        .from("user_progress")
        .select("lesson_id, status")
        .eq("user_id", user.id);

      if (data) {
        const dbProgress: ProgressMap = {};
        data.forEach((row: any) => {
          dbProgress[row.lesson_id] = (row.status as LessonStatus) || "completed";
        });

        // Merge local progress into DB (one-time sync)
        const localProgress = getLocalProgress();
        const localKeys = Object.keys(localProgress);
        const newKeys = localKeys.filter((k) => !dbProgress[k]);

        if (newKeys.length > 0) {
          const inserts = newKeys.map((lesson_id) => ({
            user_id: user.id,
            lesson_id,
            status: localProgress[lesson_id],
            completed: localProgress[lesson_id] === "completed",
          }));
          await supabase.from("user_progress").upsert(inserts, { onConflict: "user_id,lesson_id" });
          newKeys.forEach((k) => { dbProgress[k] = localProgress[k]; });
        }

        localStorage.removeItem(STORAGE_KEY);
        setProgress(dbProgress);
      }
    };

    loadFromDb();
  }, [user]);

  const getLessonStatus = useCallback(
    (lessonId: string): LessonStatus => progress[lessonId] || "not_started",
    [progress]
  );

  const isCompleted = useCallback(
    (lessonId: string) => progress[lessonId] === "completed",
    [progress]
  );

  const startLesson = useCallback(async (lessonId: string) => {
    const current = progress[lessonId];
    if (current && current !== "not_started") return; // already started

    setProgress((prev) => {
      const next = { ...prev, [lessonId]: "in_progress" as LessonStatus };
      if (!user) saveLocalProgress(next);
      return next;
    });

    if (user) {
      await supabase
        .from("user_progress")
        .upsert(
          { user_id: user.id, lesson_id: lessonId, status: "in_progress", completed: false },
          { onConflict: "user_id,lesson_id" }
        );
    }
  }, [user, progress]);


  const completedCount = useCallback(
    (lessonIds: string[]) => lessonIds.filter((id) => progress[id] === "completed").length,
    [progress]
  );

  // Refresh progress from DB (useful after homework status changes)
  const refreshProgress = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_progress")
      .select("lesson_id, status")
      .eq("user_id", user.id);
    if (data) {
      const dbProgress: ProgressMap = {};
      data.forEach((row: any) => {
        dbProgress[row.lesson_id] = (row.status as LessonStatus) || "completed";
      });
      setProgress(dbProgress);
    }
  }, [user]);

  return { getLessonStatus, isCompleted, startLesson, completedCount, progress, refreshProgress };
}
