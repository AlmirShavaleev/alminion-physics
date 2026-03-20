import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type HomeworkSubmission = {
  id: string;
  user_id: string;
  lesson_id: string;
  file_path: string;
  original_filename: string;
  submitted_at: string;
  status: string;
  created_at: string;
  teacher_comment: string | null;
};

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

export function useHomeworkSubmission(lessonId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["homework-submission", lessonId, user?.id],
    queryFn: async () => {
      if (!user || !lessonId) return null;
      const { data, error } = await supabase
        .from("homework_submissions")
        .select("*")
        .eq("user_id", user.id)
        .eq("lesson_id", lessonId)
        .maybeSingle();
      if (error) throw error;
      return data as HomeworkSubmission | null;
    },
    enabled: !!user && !!lessonId,
  });
}

export function useAllHomeworkSubmissions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["homework-submissions-all", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("homework_submissions")
        .select("*")
        .eq("user_id", user.id)
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return data as HomeworkSubmission[];
    },
    enabled: !!user,
  });
}

export function useUploadHomework(lessonId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      if (!user) throw new Error("Необходимо войти в аккаунт");

      // Validate
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Разрешены только PDF файлы");
      }
      if (file.size > MAX_FILE_SIZE) {
        throw new Error("Максимальный размер файла — 15 МБ");
      }

      // Generate safe storage key — no original filename in path
      const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
      const safeName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const filePath = `${user.id}/${lessonId}/${safeName}`;

      // Check if submission already exists
      const { data: existing } = await supabase
        .from("homework_submissions")
        .select("id, file_path")
        .eq("user_id", user.id)
        .eq("lesson_id", lessonId)
        .maybeSingle();

      // Delete old file if replacing
      if (existing?.file_path) {
        await supabase.storage.from("homework").remove([existing.file_path]);
      }

      // Upload new file
      const { error: uploadError } = await supabase.storage
        .from("homework")
        .upload(filePath, file, { contentType: "application/pdf" });
      if (uploadError) throw uploadError;

      // Upsert submission record
      const submissionData = {
        user_id: user.id,
        lesson_id: lessonId,
        file_path: filePath,
        original_filename: file.name,
        submitted_at: new Date().toISOString(),
        status: "submitted",
      };

      if (existing) {
        const { error } = await supabase
          .from("homework_submissions")
          .update(submissionData)
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("homework_submissions")
          .insert(submissionData);
        if (error) throw error;
      }

      return submissionData;
    },
    onSuccess: () => {
      toast.success("ДЗ успешно загружено!");
      queryClient.invalidateQueries({ queryKey: ["homework-submission", lessonId] });
      queryClient.invalidateQueries({ queryKey: ["homework-submissions-all"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
