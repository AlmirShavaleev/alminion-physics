export type SectionGroup = "part1" | "part2";

export type Section = {
  number: number;
  title: string;
  colorClass: string;
  group: SectionGroup;
};

export const SECTIONS: readonly Section[] = [
  // 1 часть — задания 1–12
  { number: 1, title: "Планиметрия (базовая)", colorClass: "bg-topic-p1-1", group: "part1" },
  { number: 2, title: "Вектор и координаты", colorClass: "bg-topic-p1-2", group: "part1" },
  { number: 3, title: "Стереометрия (базовая)", colorClass: "bg-topic-p1-3", group: "part1" },
  { number: 4, title: "Теория вероятностей", colorClass: "bg-topic-p1-4", group: "part1" },
  { number: 5, title: "Уравнения", colorClass: "bg-topic-p1-5", group: "part1" },
  { number: 6, title: "Функции и графики", colorClass: "bg-topic-p1-6", group: "part1" },
  { number: 7, title: "Производная", colorClass: "bg-topic-p1-7", group: "part1" },
  { number: 8, title: "Первообразная", colorClass: "bg-topic-p1-8", group: "part1" },
  { number: 9, title: "Текстовые задачи", colorClass: "bg-topic-p1-9", group: "part1" },
  { number: 10, title: "Графики функций", colorClass: "bg-topic-p1-10", group: "part1" },
  { number: 11, title: "Наибольшее и наименьшее", colorClass: "bg-topic-p1-11", group: "part1" },
  { number: 12, title: "Исследование функций", colorClass: "bg-topic-p1-12", group: "part1" },
  // 2 часть — задания 13–19
  { number: 13, title: "Тригонометрия", colorClass: "bg-topic-trig", group: "part2" },
  { number: 14, title: "Стереометрия", colorClass: "bg-topic-stereo", group: "part2" },
  { number: 15, title: "Неравенства", colorClass: "bg-topic-ineq", group: "part2" },
  { number: 16, title: "Экономическая задача", colorClass: "bg-topic-econ", group: "part2" },
  { number: 17, title: "Планиметрия", colorClass: "bg-topic-geom", group: "part2" },
  { number: 18, title: "Задачи с параметром", colorClass: "bg-topic-param", group: "part2" },
  { number: 19, title: "Олимпиадная задача", colorClass: "bg-topic-olymp", group: "part2" },
] as const;

export const PART1_SECTIONS = SECTIONS.filter((s) => s.group === "part1");
export const PART2_SECTIONS = SECTIONS.filter((s) => s.group === "part2");

export const MATERIAL_CATEGORIES = [
  { slug: "cheatsheets", title: "Шпаргалки" },
  { slug: "guides", title: "Методички" },
  { slug: "theory", title: "Теория" },
] as const;

export function getSectionMeta(num: number) {
  return SECTIONS.find((s) => s.number === num);
}

export type Subtopic = {
  key: string;
  label: string;
};

export const SECTION_18_SUBTOPICS: readonly Subtopic[] = [
  { key: "functions", label: "Функции" },
  { key: "graphs", label: "Графики" },
  { key: "algebra", label: "Алгебра" },
] as const;
