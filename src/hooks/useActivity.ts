import { useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type ActivityEventType =
  | "lesson_opened"
  | "lesson_started"
  | "lesson_completed"
  | "section_opened"
  | "test_started"
  | "test_completed"
  | "task_solved";

export type ActivityEntityType = "lesson" | "section" | "test" | "task";

interface TrackOptions {
  eventType: ActivityEventType;
  entityType: ActivityEntityType;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

// Debounce window per event key (ms)
const DEDUP_WINDOW = 5000;

export function useActivity() {
  const { user } = useAuth();
  const recentRef = useRef<Map<string, number>>(new Map());

  const track = useCallback(
    async ({ eventType, entityType, entityId, metadata }: TrackOptions) => {
      if (!user) return;

      // Deduplicate: skip if same event fired within window
      const key = `${eventType}:${entityType}:${entityId ?? ""}`;
      const now = Date.now();
      const last = recentRef.current.get(key);
      if (last && now - last < DEDUP_WINDOW) return;
      recentRef.current.set(key, now);

      await supabase.from("user_activity").insert([{
        user_id: user.id,
        event_type: eventType,
        entity_type: entityType,
        entity_id: entityId ?? null,
        metadata: (metadata ?? {}) as any,
      }]);
    },
    [user]
  );

  return { track };
}
