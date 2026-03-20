import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";

type Mode = "login" | "signup" | "forgot";

const AuthPage = () => {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Вы вошли в аккаунт");
      navigate("/dashboard");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Пароль должен быть не менее 6 символов");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Проверьте почту для подтверждения регистрации");
      setMode("login");
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Ссылка для сброса пароля отправлена на почту");
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {mode === "login" && "Вход"}
            {mode === "signup" && "Регистрация"}
            {mode === "forgot" && "Сброс пароля"}
          </CardTitle>
          <CardDescription>
            {mode === "login" && "Войдите, чтобы сохранять прогресс"}
            {mode === "signup" && "Создайте аккаунт для отслеживания прогресса"}
            {mode === "forgot" && "Укажите email для восстановления"}
          </CardDescription>
        </CardHeader>

        <form onSubmit={mode === "login" ? handleLogin : mode === "signup" ? handleSignup : handleForgot}>
          <CardContent className="space-y-4">
            {mode === "signup" && (
              <Input
                placeholder="Имя"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {mode !== "forgot" && (
              <Input
                type="password"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            )}
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Загрузка..." : mode === "login" ? "Войти" : mode === "signup" ? "Зарегистрироваться" : "Отправить ссылку"}
            </Button>

            {mode === "login" && (
              <>
                <button type="button" className="text-sm text-muted-foreground hover:text-primary" onClick={() => setMode("forgot")}>
                  Забыли пароль?
                </button>
                <p className="text-sm text-muted-foreground">
                  Нет аккаунта?{" "}
                  <button type="button" className="text-primary hover:underline" onClick={() => setMode("signup")}>
                    Зарегистрироваться
                  </button>
                </p>
              </>
            )}
            {mode === "signup" && (
              <p className="text-sm text-muted-foreground">
                Уже есть аккаунт?{" "}
                <button type="button" className="text-primary hover:underline" onClick={() => setMode("login")}>
                  Войти
                </button>
              </p>
            )}
            {mode === "forgot" && (
              <button type="button" className="text-sm text-primary hover:underline" onClick={() => setMode("login")}>
                ← Вернуться ко входу
              </button>
            )}

            <Link to="/course" className="text-sm text-muted-foreground hover:text-foreground">
              Продолжить без аккаунта
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default AuthPage;
