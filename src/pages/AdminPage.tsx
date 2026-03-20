import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLessons, type Lesson } from "@/hooks/useLessons";
import { SECTIONS, SECTION_18_SUBTOPICS } from "@/data/sections";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Lock, Plus, Pencil, Trash2, X, Upload, Loader2 } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";

const AdminPage = () => {
  const { user, loading: authLoading } = useAuth();
  const { canManageContent, isAdmin, isLoading: roleLoading } = useUserRole();

  if (authLoading || roleLoading) {
    return <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">Загрузка...</div>;
  }

  if (!user) return <Navigate to="/auth" replace />;

  if (!canManageContent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <Lock className="h-10 w-10 text-muted-foreground opacity-40" />
        <p className="text-lg font-medium text-foreground">Доступ запрещён</p>
        <p className="text-sm text-muted-foreground">Эта страница доступна только администраторам и редакторам</p>
        <Link to="/course"><Button variant="outline">На главную</Button></Link>
      </div>
    );
  }

  return <AdminPanel />;
};

function AdminPanel() {
  const { data: allLessons, isLoading } = useLessons();
  const [editing, setEditing] = useState<{ lesson?: Lesson; sectionNumber: number } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const scrollPositionRef = useRef<number>(0);

  const handleOpenEditor = useCallback((params: { lesson?: Lesson; sectionNumber: number }) => {
    scrollPositionRef.current = window.scrollY;
    setEditing(params);
  }, []);

  const handleCloseEditor = useCallback(() => {
    const savedScroll = scrollPositionRef.current;
    setEditing(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScroll, behavior: "instant" as ScrollBehavior });
    });
  }, []);

  useEffect(() => {
    if (editing && editorRef.current) {
      requestAnimationFrame(() => {
        editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [editing]);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Управление уроками</h1>
      </div>

      {editing && (
        <div ref={editorRef}>
          <LessonEditor
            lesson={editing.lesson}
            defaultSection={editing.sectionNumber}
            onClose={handleCloseEditor}
          />
        </div>
      )}

      {isLoading && <p className="text-muted-foreground">Загрузка...</p>}

      {SECTIONS.map((section) => {
        const sectionLessons = allLessons?.filter((l) => l.section_number === section.number) ?? [];

        return (
          <div key={section.number} className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className={`inline-flex h-7 w-7 items-center justify-center rounded text-xs font-bold text-primary-foreground ${section.colorClass}`}>
                {section.number}
              </span>
              <h2 className="font-semibold text-foreground">{section.title}</h2>
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto gap-1 text-xs"
                onClick={() => handleOpenEditor({ sectionNumber: section.number })}
              >
                <Plus className="h-3.5 w-3.5" /> Добавить
              </Button>
            </div>

            <div className="space-y-1">
              {sectionLessons.length === 0 && (
                <p className="text-sm text-muted-foreground py-2 pl-9">Нет уроков</p>
              )}
              {sectionLessons.map((lesson) => (
                <div key={lesson.id} className="flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3">
                  <span className="text-xs text-muted-foreground font-mono w-8">{lesson.sort_order}</span>
                  <span className="flex-1 text-sm text-foreground truncate">{lesson.title}</span>
                  {section.number === 18 && lesson.subtopic && (
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {SECTION_18_SUBTOPICS.find((s) => s.key === lesson.subtopic)?.label ?? lesson.subtopic}
                    </span>
                  )}
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => handleOpenEditor({ lesson, sectionNumber: section.number })}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <DeleteButton lessonId={lesson.id} pdfPath={lesson.pdf_path} worksheetPath={lesson.worksheet_path} theoryPath={lesson.theory_path} worksheetHwPath={lesson.worksheet_hw_path} solutionsHwPath={lesson.solutions_hw_path} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DeleteButton({ lessonId, pdfPath, worksheetPath, theoryPath, worksheetHwPath, solutionsHwPath }: { lessonId: string; pdfPath: string | null; worksheetPath: string | null; theoryPath: string | null; worksheetHwPath: string | null; solutionsHwPath: string | null }) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Удалить урок?")) return;
    setLoading(true);
    try {
      const filesToDelete = [pdfPath, worksheetPath, theoryPath, worksheetHwPath, solutionsHwPath].filter(Boolean) as string[];
      if (filesToDelete.length > 0) {
        await supabase.storage.from("materials").remove(filesToDelete);
      }
      const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
      if (error) throw error;
      toast.success("Урок удалён");
      queryClient.invalidateQueries({ queryKey: ["lessons"] });
    } catch (err: any) {
      toast.error(err.message || "Ошибка удаления");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={handleDelete} disabled={loading}>
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
    </Button>
  );
}

function LessonEditor({
  lesson,
  defaultSection,
  onClose,
}: {
  lesson?: Lesson;
  defaultSection: number;
  onClose: () => void;
}) {
  const isNew = !lesson;
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState(lesson?.title ?? "");
  const [description, setDescription] = useState(lesson?.description ?? "");
  const [videoUrl, setVideoUrl] = useState(lesson?.video_url ?? "");
  const [sectionNumber, setSectionNumber] = useState(lesson?.section_number ?? defaultSection);
  const [subtopic, setSubtopic] = useState(lesson?.subtopic ?? (defaultSection === 18 ? "functions" : ""));
  const [sortOrder, setSortOrder] = useState(lesson?.sort_order ?? 0);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [theoryFile, setTheoryFile] = useState<File | null>(null);
  const [worksheetFile, setWorksheetFile] = useState<File | null>(null);
  const [worksheetHwFile, setWorksheetHwFile] = useState<File | null>(null);
  const [solutionsHwFile, setSolutionsHwFile] = useState<File | null>(null);

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const ext = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const path = `${folder}/${fileName}`;

    const { error } = await supabase.storage.from("materials").upload(path, file);
    if (error) throw error;
    return path;
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Введите название урока");
      return;
    }

    setSaving(true);
    try {
      let pdfPath = lesson?.pdf_path ?? null;
      let theoryPath = lesson?.theory_path ?? null;
      let worksheetPath = lesson?.worksheet_path ?? null;
      let worksheetHwPath = lesson?.worksheet_hw_path ?? null;
      let solutionsHwPath = lesson?.solutions_hw_path ?? null;

      if (pdfFile) {
        if (pdfPath) await supabase.storage.from("materials").remove([pdfPath]);
        pdfPath = await uploadFile(pdfFile, `${sectionNumber}`);
      }
      if (theoryFile) {
        if (theoryPath) await supabase.storage.from("materials").remove([theoryPath]);
        theoryPath = await uploadFile(theoryFile, `${sectionNumber}`);
      }
      if (worksheetFile) {
        if (worksheetPath) await supabase.storage.from("materials").remove([worksheetPath]);
        worksheetPath = await uploadFile(worksheetFile, `${sectionNumber}`);
      }
      if (worksheetHwFile) {
        if (worksheetHwPath) await supabase.storage.from("materials").remove([worksheetHwPath]);
        worksheetHwPath = await uploadFile(worksheetHwFile, `${sectionNumber}`);
      }
      if (solutionsHwFile) {
        if (solutionsHwPath) await supabase.storage.from("materials").remove([solutionsHwPath]);
        solutionsHwPath = await uploadFile(solutionsHwFile, `${sectionNumber}`);
      }

      const data: Record<string, any> = {
        section_number: sectionNumber,
        title: title.trim(),
        description: description.trim(),
        video_url: videoUrl.trim() || null,
        pdf_path: pdfPath,
        theory_path: theoryPath,
        worksheet_path: worksheetPath,
        worksheet_hw_path: worksheetHwPath,
        solutions_hw_path: solutionsHwPath,
        sort_order: sortOrder,
        subtopic: sectionNumber === 18 ? (subtopic || "functions") : null,
      };

      if (isNew) {
        const { error } = await supabase.from("lessons").insert(data as any);
        if (error) throw error;
        toast.success("Урок создан");
      } else {
        const { error } = await supabase.from("lessons").update(data as any).eq("id", lesson.id);
        if (error) throw error;
        toast.success("Урок обновлён");
      }

      queryClient.invalidateQueries({ queryKey: ["lessons"] });
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-8 rounded-xl border border-primary/30 bg-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">{isNew ? "Новый урок" : "Редактирование"}</h3>
        <Button size="sm" variant="ghost" onClick={onClose}><X className="h-4 w-4" /></Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Раздел</Label>
          <Select value={String(sectionNumber)} onValueChange={(v) => setSectionNumber(Number(v))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {SECTIONS.map((s) => (
                <SelectItem key={s.number} value={String(s.number)}>
                  {s.number} — {s.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {sectionNumber === 18 && (
          <div>
            <Label>Подтема</Label>
            <Select value={subtopic || "functions"} onValueChange={setSubtopic}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {SECTION_18_SUBTOPICS.map((st) => (
                  <SelectItem key={st.key} value={st.key}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div>
          <Label>Порядок</Label>
          <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <div className="sm:col-span-2">
          <Label>Название</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название урока" />
        </div>
        <div className="sm:col-span-2">
          <Label>Описание</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>
        <div className="sm:col-span-2">
          <Label>Видео URL (embed)</Label>
          <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/embed/..." />
        </div>
        <div>
          <Label>Конспект (PDF)</Label>
          <div className="flex items-center gap-2 mt-1">
            <label className="flex items-center gap-2 cursor-pointer text-sm border border-border rounded-md px-3 py-2 hover:bg-accent transition-colors">
              <Upload className="h-4 w-4" />
              {pdfFile ? pdfFile.name : lesson?.pdf_path ? "Заменить" : "Выбрать"}
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          {lesson?.pdf_path && !pdfFile && <p className="text-xs text-muted-foreground mt-1 truncate">{lesson.pdf_path}</p>}
        </div>
        <div>
          <Label>Теория (PDF)</Label>
          <div className="flex items-center gap-2 mt-1">
            <label className="flex items-center gap-2 cursor-pointer text-sm border border-border rounded-md px-3 py-2 hover:bg-accent transition-colors">
              <Upload className="h-4 w-4" />
              {theoryFile ? theoryFile.name : lesson?.theory_path ? "Заменить" : "Выбрать"}
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setTheoryFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          {lesson?.theory_path && !theoryFile && <p className="text-xs text-muted-foreground mt-1 truncate">{lesson.theory_path}</p>}
        </div>
        <div>
          <Label>Рабочий лист (PDF)</Label>
          <div className="flex items-center gap-2 mt-1">
            <label className="flex items-center gap-2 cursor-pointer text-sm border border-border rounded-md px-3 py-2 hover:bg-accent transition-colors">
              <Upload className="h-4 w-4" />
              {worksheetFile ? worksheetFile.name : lesson?.worksheet_path ? "Заменить" : "Выбрать"}
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setWorksheetFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          {lesson?.worksheet_path && !worksheetFile && <p className="text-xs text-muted-foreground mt-1 truncate">{lesson.worksheet_path}</p>}
        </div>
        <div>
          <Label>Рабочий лист ДЗ (PDF)</Label>
          <div className="flex items-center gap-2 mt-1">
            <label className="flex items-center gap-2 cursor-pointer text-sm border border-border rounded-md px-3 py-2 hover:bg-accent transition-colors">
              <Upload className="h-4 w-4" />
              {worksheetHwFile ? worksheetHwFile.name : lesson?.worksheet_hw_path ? "Заменить" : "Выбрать"}
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setWorksheetHwFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          {lesson?.worksheet_hw_path && !worksheetHwFile && <p className="text-xs text-muted-foreground mt-1 truncate">{lesson.worksheet_hw_path}</p>}
        </div>
        <div>
          <Label>Решение ДЗ (PDF)</Label>
          <div className="flex items-center gap-2 mt-1">
            <label className="flex items-center gap-2 cursor-pointer text-sm border border-border rounded-md px-3 py-2 hover:bg-accent transition-colors">
              <Upload className="h-4 w-4" />
              {solutionsHwFile ? solutionsHwFile.name : lesson?.solutions_hw_path ? "Заменить" : "Выбрать"}
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setSolutionsHwFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          {lesson?.solutions_hw_path && !solutionsHwFile && <p className="text-xs text-muted-foreground mt-1 truncate">{lesson.solutions_hw_path}</p>}
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Отмена</Button>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {isNew ? "Создать" : "Сохранить"}
        </Button>
      </div>
    </div>
  );
}

export default AdminPage;
