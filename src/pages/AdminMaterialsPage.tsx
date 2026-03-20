import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMaterials, type SectionMaterial } from "@/hooks/useMaterials";
import { SECTIONS, MATERIAL_CATEGORIES } from "@/data/sections";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Upload, Loader2, ArrowLeft, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

export default function AdminMaterialsPage() {
  const { data: allMaterials, isLoading } = useMaterials();
  const [adding, setAdding] = useState(false);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/admin/lessons">
            <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Управление материалами</h1>
        </div>
        <Button size="sm" className="gap-1" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" /> Добавить
        </Button>
      </div>

      {adding && <MaterialEditor onClose={() => setAdding(false)} />}

      {isLoading && <p className="text-muted-foreground">Загрузка...</p>}

      {MATERIAL_CATEGORIES.map((cat) => {
        const catMaterials = allMaterials?.filter((m) => m.category === cat.slug) ?? [];
        if (catMaterials.length === 0 && !isLoading) return null;

        return (
          <div key={cat.slug} className="mb-8">
            <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" /> {cat.title}
            </h2>
            <div className="space-y-1">
              {catMaterials.map((mat) => (
                <div key={mat.id} className="flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3">
                  <span className="text-xs text-muted-foreground font-mono w-8">
                    №{mat.section_number}
                  </span>
                  <span className="flex-1 text-sm text-foreground truncate">{mat.title}</span>
                  <DeleteMaterialButton materialId={mat.id} filePath={mat.file_path} />
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {!isLoading && (!allMaterials || allMaterials.length === 0) && !adding && (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Материалов пока нет. Нажмите «Добавить».</p>
        </div>
      )}
    </div>
  );
}

function DeleteMaterialButton({ materialId, filePath }: { materialId: string; filePath: string }) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Удалить материал?")) return;
    setLoading(true);
    try {
      await supabase.storage.from("materials").remove([filePath]);
      const { error } = await supabase.from("section_materials").delete().eq("id", materialId);
      if (error) throw error;
      toast.success("Материал удалён");
      queryClient.invalidateQueries({ queryKey: ["section_materials"] });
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

function MaterialEditor({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [sectionNumber, setSectionNumber] = useState(1);
  const [category, setCategory] = useState("cheatsheets");
  const [sortOrder, setSortOrder] = useState(0);
  const [file, setFile] = useState<File | null>(null);

  const handleSave = async () => {
    if (!title.trim()) { toast.error("Введите название"); return; }
    if (!file) { toast.error("Выберите PDF-файл"); return; }

    setSaving(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const path = `materials-lib/${category}/${sectionNumber}/${fileName}`;

      const { error: uploadErr } = await supabase.storage.from("materials").upload(path, file);
      if (uploadErr) throw uploadErr;

      const { error } = await supabase.from("section_materials").insert({
        section_number: sectionNumber,
        category,
        title: title.trim(),
        file_path: path,
        sort_order: sortOrder,
      });
      if (error) throw error;

      toast.success("Материал добавлен");
      queryClient.invalidateQueries({ queryKey: ["section_materials"] });
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-8 rounded-xl border border-primary/30 bg-card p-6">
      <h3 className="font-semibold text-foreground mb-4">Новый материал</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Категория</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {MATERIAL_CATEGORIES.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>{c.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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
        <div className="sm:col-span-2">
          <Label>Название (напр. «Теория», «Шпаргалка», «Формулы»)</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Теория" />
        </div>
        <div>
          <Label>Порядок</Label>
          <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <div>
          <Label>PDF-файл</Label>
          <label className="flex items-center gap-2 cursor-pointer text-sm border border-border rounded-md px-3 py-2 hover:bg-accent transition-colors mt-1">
            <Upload className="h-4 w-4" />
            {file ? file.name : "Выбрать файл"}
            <input type="file" accept=".pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Отмена</Button>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Добавить
        </Button>
      </div>
    </div>
  );
}
