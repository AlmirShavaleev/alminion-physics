import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Lesson = {
  id: string;
  section_number: number;
  title: string;
  description: string;
  video_url: string | null;
  pdf_path: string | null;
  theory_path: string | null;
  worksheet_path: string | null;
  worksheet_hw_path: string | null;
  solutions_hw_path: string | null;
  sort_order: number;
  subtopic: string | null;
};

export function useLessons(sectionNumber?: number) {
  return useQuery({
    queryKey: ["lessons", sectionNumber],
    queryFn: async () => {
      let query = supabase
        .from("lessons")
        .select("*")
        .order("sort_order", { ascending: true });

      if (sectionNumber) {
        query = query.eq("section_number", sectionNumber);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Lesson[];
    },
  });
}

export function useLesson(id: string | undefined) {
  return useQuery({
    queryKey: ["lesson", id],
    queryFn: async () => {
      if (!id) throw new Error("No lesson id");
      const { data, error } = await supabase
        .from("lessons")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Lesson;
    },
    enabled: !!id,
  });
}

export function getStorageUrl(path: string | null): string | null {
  if (!path) return null;
  const { data } = supabase.storage.from("materials").getPublicUrl(path);
  return data.publicUrl;
}
