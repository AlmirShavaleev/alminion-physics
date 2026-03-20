import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  PenTool,
  ClipboardCheck,
  TrendingUp,
  FileText,
  BookMarked,
  Lightbulb,
  ArrowRight,
  LogIn,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/ThemeToggle";
import minionMath from "@/assets/minion-math.png";
import minionThink from "@/assets/minion-think.png";
import minionLogo from "@/assets/minion-logo-cropped.png";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] as const },
  }),
};

const FEATURES = [
  {
    icon: BookOpen,
    title: "Теория",
    desc: "Понятные объяснения и структурированные материалы",
    color: "from-primary/20 to-primary/5",
    iconColor: "text-primary",
  },
  {
    icon: PenTool,
    title: "Практика",
    desc: "Задачи по темам и по номерам ЕГЭ",
    color: "from-topic-stereo/20 to-topic-stereo/5",
    iconColor: "text-topic-stereo",
  },
  {
    icon: ClipboardCheck,
    title: "Домашние задания",
    desc: "Загрузка решений, проверка и обратная связь",
    color: "from-topic-econ/20 to-topic-econ/5",
    iconColor: "text-topic-econ",
  },
  {
    icon: TrendingUp,
    title: "Прогресс",
    desc: "Отслеживание пути подготовки и результатов",
    color: "from-topic-param/20 to-topic-param/5",
    iconColor: "text-topic-param",
  },
];

const SECTIONS = [
  { label: "1 часть", desc: "Задания 1–12", link: "/course", accent: "bg-primary" },
  { label: "13 Тригонометрия", desc: "Уравнения и преобразования", link: "/section/13", accent: "bg-topic-trig" },
  { label: "14 Стереометрия", desc: "Тела и сечения", link: "/section/14", accent: "bg-topic-stereo" },
  { label: "15 Неравенства", desc: "Логарифмические и показательные", link: "/section/15", accent: "bg-topic-ineq" },
  { label: "16 Экономическая задача", desc: "Кредиты, вклады, оптимизация", link: "/section/16", accent: "bg-topic-econ" },
  { label: "17 Планиметрия", desc: "Геометрия на плоскости", link: "/section/17", accent: "bg-topic-geom" },
  { label: "18 Задачи с параметром", desc: "Исследование с параметром", link: "/section/18", accent: "bg-topic-param" },
  { label: "19 Олимпиадная задача", desc: "Нестандартные задачи", link: "/section/19", accent: "bg-topic-olymp" },
];

const MATERIALS = [
  { icon: FileText, title: "Шпаргалки", desc: "Ключевые формулы на одной странице" },
  { icon: BookMarked, title: "Методички", desc: "Пошаговые алгоритмы решения" },
  { icon: Lightbulb, title: "Теория", desc: "Полный справочник по темам" },
];

export default function LandingPage() {
  const { user } = useAuth();
  const ctaLink = user ? "/course" : "/course";

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/40 shadow-[0_1px_3px_0_hsl(var(--foreground)/0.04)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/"
              className="group flex items-center gap-2 transition-opacity duration-200 hover:opacity-80"
            >
              <img src={minionLogo} alt="" className="h-[22px] w-[22px] rounded-full" />
              <span className="text-[15px] font-bold tracking-[-0.01em] text-foreground">
                ЕГЭ<span className="text-primary ml-[1px]">Математика</span>
              </span>
            </Link>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <a
              href="https://physics.alminion.ru"
              className="text-[15px] font-bold tracking-[-0.01em] text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              ЕГЭ<span className="text-[hsl(220_70%_55%)] ml-[1px]">Физика</span>
            </a>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {user ? (
              <Button asChild size="sm">
                <Link to="/course">Перейти к курсу</Link>
              </Button>
            ) : (
              <Button variant="ghost" size="sm" asChild>
                <Link to="/auth" className="gap-1.5">
                  <LogIn className="h-4 w-4" />
                  Войти
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 px-4 sm:px-6">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-[hsl(45_90%_55%/0.08)] rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
              backgroundSize: "60px 60px",
            }}
          />
        </div>

        {/* Minion illustrations — decorative, visible on all screens */}
        <div className="flex justify-center gap-6 mt-8 lg:hidden">
          <motion.img
            src={minionMath}
            alt=""
            className="w-20 max-w-[100px] h-auto opacity-40 dark:opacity-30 select-none pointer-events-none"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 0.4, y: 0 }}
            transition={{ delay: 0.8, duration: 0.7 }}
            aria-hidden="true"
          />
          <motion.img
            src={minionThink}
            alt=""
            className="w-18 max-w-[90px] h-auto opacity-40 dark:opacity-30 select-none pointer-events-none"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 0.4, y: 0 }}
            transition={{ delay: 1, duration: 0.7 }}
            aria-hidden="true"
          />
        </div>
        <motion.img
          src={minionMath}
          alt=""
          className="absolute hidden lg:block left-[5%] bottom-16 w-28 opacity-50 dark:opacity-40 select-none pointer-events-none"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.5, y: 0 }}
          transition={{ delay: 0.8, duration: 0.7 }}
          aria-hidden="true"
        />
        <motion.img
          src={minionThink}
          alt=""
          className="absolute hidden lg:block right-[5%] bottom-24 w-24 opacity-50 dark:opacity-40 select-none pointer-events-none"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.5, y: 0 }}
          transition={{ delay: 1, duration: 0.7 }}
          aria-hidden="true"
        />

        <div className="max-w-3xl mx-auto text-center relative">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={0}
          >
            <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary mb-6">
              Профильный уровень • 2025
            </span>
          </motion.div>

          <motion.h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-5"
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={1}
          >
            Подготовка к ЕГЭ
            <br />
            <span className="text-primary">по математике</span>
          </motion.h1>

          <motion.p
            className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-4"
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={2}
          >
            Теория, практика, домашние задания, проверка решений и система прогресса — всё в одной платформе.
          </motion.p>

          <motion.blockquote
            className="text-base sm:text-lg italic text-muted-foreground/60 mb-10 max-w-lg mx-auto leading-relaxed font-light"
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={3}
          >
            «Человек всю жизнь учится находить ответы.
            <br />
            Но истину находят лишь те,
            <br />
            чьё сердце ищет смысл.»
          </motion.blockquote>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={4}
          >
            <Button asChild size="lg" className="text-base px-8 py-6 rounded-xl shadow-lg shadow-primary/20 gap-2">
              <Link to={ctaLink}>
                Начать подготовку
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <motion.div
            className="text-center mb-12"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={fadeUp}
            custom={0}
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
              Что внутри платформы
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Всё, что нужно для системной подготовки к экзамену
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                className={`rounded-2xl p-6 bg-gradient-to-br ${f.color} border border-border/50 backdrop-blur-sm`}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-30px" }}
                variants={fadeUp}
                custom={i}
              >
                <f.icon className={`h-8 w-8 ${f.iconColor} mb-4`} />
                <h3 className="font-semibold text-foreground mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Structure */}
      <section className="relative py-16 sm:py-24 px-4 sm:px-6">
        {/* Minion accent — structure section */}
        <div className="flex justify-end px-4 mb-4 lg:hidden">
          <motion.img
            src={minionThink}
            alt=""
            className="w-16 max-w-[80px] h-auto opacity-35 dark:opacity-25 select-none pointer-events-none"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 0.35, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            aria-hidden="true"
          />
        </div>
        <motion.img
          src={minionThink}
          alt=""
          className="absolute hidden lg:block right-[3%] top-12 w-20 opacity-40 dark:opacity-30 select-none pointer-events-none"
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 0.4, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          aria-hidden="true"
        />
        <div className="max-w-5xl mx-auto">
          <motion.div
            className="text-center mb-12"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={fadeUp}
            custom={0}
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
              Структура подготовки
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Полное покрытие всех заданий профильного ЕГЭ
            </p>
          </motion.div>

          <div className="grid gap-3 sm:grid-cols-2">
            {SECTIONS.map((s, i) => (
              <motion.div
                key={s.label}
                className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 hover:border-primary/30 hover:shadow-sm transition-all cursor-default"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-20px" }}
                variants={fadeUp}
                custom={i * 0.5}
              >
                <div className={`h-2 w-2 rounded-full shrink-0 ${s.accent}`} />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground text-sm">{s.label}</h3>
                  <p className="text-xs text-muted-foreground">{s.desc}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Materials */}
      <section className="relative py-16 sm:py-24 px-4 sm:px-6 bg-muted/30">
        <div className="flex justify-start px-4 mb-4 lg:hidden">
          <motion.img
            src={minionMath}
            alt=""
            className="w-16 max-w-[80px] h-auto opacity-35 dark:opacity-25 select-none pointer-events-none"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 0.35, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            aria-hidden="true"
          />
        </div>
        <motion.img
          src={minionMath}
          alt=""
          className="absolute hidden lg:block left-[3%] bottom-8 w-20 opacity-40 dark:opacity-30 select-none pointer-events-none"
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 0.4, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          aria-hidden="true"
        />
        <div className="max-w-4xl mx-auto">
          <motion.div
            className="text-center mb-12"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={fadeUp}
            custom={0}
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
              Материалы
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Дополнительные ресурсы для углублённой подготовки
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-3">
            {MATERIALS.map((m, i) => (
              <motion.div
                key={m.title}
                className="rounded-2xl border border-border bg-card p-6 text-center"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-30px" }}
                variants={fadeUp}
                custom={i}
              >
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10 mb-4">
                  <m.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-1">{m.title}</h3>
                <p className="text-sm text-muted-foreground">{m.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-28 px-4 sm:px-6 bg-muted/30">
        <motion.div
          className="max-w-2xl mx-auto text-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={fadeUp}
          custom={0}
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">
            Готов к подготовке?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Начни систематическую подготовку прямо сейчас. Каждый решённый номер приближает тебя к результату.
          </p>
          <Button asChild size="lg" className="text-base px-8 py-6 rounded-xl shadow-lg shadow-primary/20 gap-2">
            <Link to={ctaLink}>
              Перейти к подготовке
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
        </motion.div>
      </section>

      {/* Donate */}
      <section className="py-16 sm:py-24 px-4 sm:px-6">
        <motion.div
          className="max-w-xl mx-auto text-center rounded-2xl border border-border bg-card p-8 sm:p-12"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={fadeUp}
          custom={0}
        >
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10 mb-5">
            <BookMarked className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
            Поддержать проект
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto leading-relaxed">
            Этот сайт создан для помощи ученикам в подготовке к экзаменам. Если вы хотите поддержать развитие проекта, вы можете сделать пожертвование.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="text-base px-8 py-6 rounded-xl shadow-lg shadow-primary/20 gap-2">
              <a href="https://legacy-ef.com/tselevye-kapitaly/lycee1/" target="_blank" rel="noopener noreferrer">
                Фонд Legacy
                <ArrowRight className="h-5 w-5" />
              </a>
            </Button>
            <Button asChild size="lg" className="text-base px-8 py-6 rounded-xl shadow-lg shadow-primary/20 gap-2">
              <a href="https://po500.ru/" target="_blank" rel="noopener noreferrer">
                По500
                <ArrowRight className="h-5 w-5" />
              </a>
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <img src={minionMath} alt="" className="h-8 w-8 opacity-60 dark:opacity-50" aria-hidden="true" />
            ЕГЭ<span className="text-primary font-semibold">Математика</span> © {new Date().getFullYear()}
          </span>
          <span>Бесплатная платформа подготовки к профильному ЕГЭ</span>
        </div>
      </footer>
    </div>
  );
}
