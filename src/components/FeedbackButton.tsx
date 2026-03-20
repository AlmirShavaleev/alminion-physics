import { useState, useRef } from "react";
import { MessageSquarePlus, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const FEEDBACK_TYPES = [
  { value: "bug", label: "Ошибка на сайте" },
  { value: "lesson", label: "Проблема с уроком" },
  { value: "suggestion", label: "Предложение" },
  { value: "other", label: "Другое" },
];

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { user, displayName } = useAuth();
  const location = useLocation();

  const handleOpen = () => {
    setSubmitted(false);
    setName(displayName || "");
    setEmail(user?.email || "");
    setType("");
    setMessage("");
    setFile(null);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !type) return;

    setLoading(true);
    try {
      let screenshotUrl: string | null = null;

      if (file) {
        const ext = file.name.split(".").pop();
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("feedback")
          .upload(path, file);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage
          .from("feedback")
          .getPublicUrl(path);
        screenshotUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from("feedback_reports").insert({
        user_id: user?.id || null,
        name: name.trim(),
        email: email.trim(),
        type,
        message: message.trim(),
        page_url: location.pathname,
        screenshot_url: screenshotUrl,
      });

      if (error) throw error;
      setSubmitted(true);
    } catch (err: any) {
      toast.error("Не удалось отправить сообщение: " + (err.message || ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-lg transition-all duration-200 hover:scale-105 hover:shadow-xl active:scale-95 md:px-5 md:py-3"
      >
        <MessageSquarePlus className="h-4 w-4" />
        <span className="hidden sm:inline">Сообщить о проблеме</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {submitted ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <MessageSquarePlus className="h-7 w-7 text-primary" />
              </div>
              <DialogHeader>
                <DialogTitle>Спасибо! Сообщение отправлено.</DialogTitle>
                <DialogDescription>
                  Мы обязательно проверим и исправим проблему.
                </DialogDescription>
              </DialogHeader>
              <Button onClick={() => setOpen(false)} className="mt-2">
                Закрыть
              </Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Наш сайт только недавно запущен</DialogTitle>
                <DialogDescription className="space-y-2 text-left">
                  <p>
                    Мы только запустили платформу, поэтому на сайте могут
                    встречаться ошибки или небольшие недочёты.
                  </p>
                  <p>
                    Если вы заметили проблему, что-то работает неправильно или
                    есть идея как сделать сайт лучше — пожалуйста, напишите нам.
                  </p>
                  <p>
                    Ваше сообщение помогает нам улучшать платформу и делать
                    обучение удобнее для всех.
                  </p>
                  <p className="font-medium text-foreground">
                    Спасибо за помощь!
                  </p>
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="fb-name">Имя</Label>
                    <Input
                      id="fb-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ваше имя"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="fb-email">Email</Label>
                    <Input
                      id="fb-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Тип сообщения</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите тип" />
                    </SelectTrigger>
                    <SelectContent>
                      {FEEDBACK_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fb-message">Сообщение *</Label>
                  <Textarea
                    id="fb-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Опишите проблему или предложение..."
                    rows={4}
                    required
                  />
                </div>

                <div className="rounded-md border border-dashed border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Страница: <code className="text-xs">{location.pathname}</code>
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Скриншот (необязательно)</Label>
                  <div
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" />
                    {file ? (
                      <span className="flex items-center gap-1 text-foreground">
                        {file.name}
                        <X
                          className="h-3.5 w-3.5 cursor-pointer text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFile(null);
                          }}
                        />
                      </span>
                    ) : (
                      "Прикрепить изображение"
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading || !message.trim() || !type}
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Отправить сообщение
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
