import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type SectionMaterial = {
  id: string;
  section_number: number;
  category: string;
  title: string;
  file_path: string;
  sort_order: number;
  created_at: string;
};

export function useMaterials(category?: string) {
  return useQuery({
    queryKey: ["section_materials", category],
    queryFn: async () => {
      let query = supabase
        .from("section_materials")
        .select("*")
        .order("section_number", { ascending: true })
        .order("sort_order", { ascending: true });

      if (category) {
        query = query.eq("category", category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as SectionMaterial[];
    },
  });
}

export function getMaterialUrl(path: string): string {
  const { data } = supabase.storage.from("materials").getPublicUrl(path);
  return data.publicUrl;
}
