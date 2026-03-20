import { BookOpen, ChevronDown, Library, Layers, ShieldCheck, BarChart3, GraduationCap, Users, ClipboardList, FileText, Table2, MessageSquare } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Link, useLocation } from "react-router-dom";
import { PART1_SECTIONS, PART2_SECTIONS, MATERIAL_CATEGORIES, SECTION_18_SUBTOPICS, type Section } from "@/data/sections";
import { useLessons, type Lesson } from "@/hooks/useLessons";
import { useProgress } from "@/hooks/useProgress";
import { useUserRole } from "@/hooks/useUserRole";
import { LessonStatusBadge, type LessonStatus } from "@/components/LessonStatusBadge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

function SectionItem({
  section,
  lessons,
  collapsed,
  getLessonStatus,
  pathname,
}: {
  section: Section;
  lessons: Lesson[];
  collapsed: boolean;
  getLessonStatus: (id: string) => LessonStatus;
  pathname: string;
}) {
  const isTopicActive =
    pathname === `/section/${section.number}` ||
    lessons.some((l) => pathname === `/lesson/${l.id}`);

  const isSection18 = section.number === 18;

  return (
    <Collapsible defaultOpen={isTopicActive}>
      <SidebarGroup className="py-0">
        <CollapsibleTrigger className="w-full group">
          <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:bg-accent/50 rounded-md transition-colors">
            <span className="flex items-center gap-2">
              <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold text-primary-foreground ${section.colorClass}`}>
                {section.number}
              </span>
              {!collapsed && <span>{section.title}</span>}
            </span>
            {!collapsed && (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=closed]:-rotate-90" />
            )}
          </SidebarGroupLabel>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarGroupContent>
            <SidebarMenu>
              {!collapsed && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <NavLink to={`/section/${section.number}`} end className="hover:bg-accent/50 text-xs text-muted-foreground" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                      Все уроки →
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {isSection18 && !collapsed ? (
                // Group lessons by subtopic for section 18
                SECTION_18_SUBTOPICS.map((st) => {
                  const subtopicLessons = lessons.filter((l) => (l.subtopic || "functions") === st.key);
                  if (subtopicLessons.length === 0) return null;
                  return (
                    <div key={st.key}>
                      <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                        {st.label}
                      </div>
                      {subtopicLessons.map((lesson) => {
                        const status = getLessonStatus(lesson.id);
                        return (
                          <SidebarMenuItem key={lesson.id}>
                            <SidebarMenuButton asChild>
                              <NavLink to={`/lesson/${lesson.id}`} end className="hover:bg-accent/50 text-sm flex items-center gap-2" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                                {status !== "not_started" && <LessonStatusBadge status={status} compact />}
                                <span className={status !== "not_started" ? "" : "ml-[22px]"}>{lesson.title}</span>
                              </NavLink>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        );
                      })}
                    </div>
                  );
                })
              ) : (
                lessons.map((lesson) => {
                  const status = getLessonStatus(lesson.id);
                  return (
                    <SidebarMenuItem key={lesson.id}>
                      <SidebarMenuButton asChild>
                        <NavLink to={`/lesson/${lesson.id}`} end className="hover:bg-accent/50 text-sm flex items-center gap-2" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                          {status !== "not_started" && <LessonStatusBadge status={status} compact />}
                          {!collapsed && <span className={status !== "not_started" ? "" : "ml-[22px]"}>{lesson.title}</span>}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}

const ADMIN_ONLY_LINKS = [
  { title: "Аналитика", url: "/admin/analytics", icon: BarChart3 },
  { title: "Пользователи", url: "/admin/users", icon: Users },
  { title: "Обратная связь", url: "/admin/feedback", icon: MessageSquare },
];

const EDITOR_LINKS = [
  { title: "Уроки", url: "/admin/lessons", icon: GraduationCap },
  { title: "Таблица уроков", url: "/admin/lesson-materials", icon: Table2 },
  { title: "Домашние задания", url: "/admin/homework", icon: ClipboardList },
  { title: "Материалы", url: "/admin/materials", icon: FileText },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { getLessonStatus } = useProgress();
  const { data: allLessons } = useLessons();
  const { isAdmin, canManageContent } = useUserRole();

  const getLessonsForSection = (num: number) =>
    allLessons?.filter((l) => l.section_number === num) ?? [];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-3 space-y-1.5">
        <Link to="/" className="flex items-center gap-2 font-semibold text-foreground hover:text-primary transition-colors">
          <BookOpen className="h-5 w-5 text-primary" />
          {!collapsed && <span>ЕГЭ Математика</span>}
        </Link>
        {!collapsed && (
          <a href="https://physics.alminion.ru" className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors pl-7">
            ЕГЭ Физика
          </a>
        )}
      </SidebarHeader>
      <SidebarContent>
        {/* 1 Часть */}
        <Collapsible defaultOpen={location.pathname === "/part1" || PART1_SECTIONS.some((s) => location.pathname === `/section/${s.number}`)}>
          <SidebarGroup className="py-0">
            <CollapsibleTrigger className="w-full group">
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:bg-accent/50 rounded-md transition-colors">
                <span className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary" />
                  {!collapsed && <span>1 Часть</span>}
                </span>
                {!collapsed && (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=closed]:-rotate-90" />
                )}
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {!collapsed && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <NavLink to="/part1" end className="hover:bg-accent/50 text-xs text-muted-foreground" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                          Все задания →
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {PART1_SECTIONS.map((section) => {
                    const sectionLessons = getLessonsForSection(section.number);
                    const isActive = location.pathname === `/section/${section.number}` || sectionLessons.some((l) => location.pathname === `/lesson/${l.id}`);
                    return (
                      <SidebarMenuItem key={section.number}>
                        <SidebarMenuButton asChild>
                          <NavLink to={`/section/${section.number}`} end className="hover:bg-accent/50 text-sm flex items-center gap-2" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                            <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold text-primary-foreground ${section.colorClass}`}>
                              {section.number}
                            </span>
                            {!collapsed && <span>{section.title}</span>}
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Sections 13–19 */}
        {PART2_SECTIONS.map((section) => (
          <SectionItem
            key={section.number}
            section={section}
            lessons={getLessonsForSection(section.number)}
            collapsed={collapsed}
            getLessonStatus={getLessonStatus}
            pathname={location.pathname}
          />
        ))}

        {/* Материалы */}
        <Collapsible defaultOpen={location.pathname.startsWith("/materials")}>
          <SidebarGroup className="pt-2 border-t border-sidebar-border mt-2">
            <CollapsibleTrigger className="w-full group">
              <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:bg-accent/50 rounded-md transition-colors">
                <span className="flex items-center gap-2">
                  <Library className="h-4 w-4 text-primary" />
                  {!collapsed && <span>Материалы</span>}
                </span>
                {!collapsed && (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=closed]:-rotate-90" />
                )}
              </SidebarGroupLabel>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {MATERIAL_CATEGORIES.map((cat) => (
                    <SidebarMenuItem key={cat.slug}>
                      <SidebarMenuButton asChild>
                        <NavLink to={`/materials/${cat.slug}`} end className="hover:bg-accent/50 text-sm" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                          {!collapsed && <span>{cat.title}</span>}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Админ / Редактор */}
        {canManageContent && (
          <Collapsible defaultOpen={location.pathname.startsWith("/admin")}>
            <SidebarGroup className="pt-2 border-t border-sidebar-border mt-2">
              <CollapsibleTrigger className="w-full group">
                <SidebarGroupLabel className="flex items-center justify-between cursor-pointer hover:bg-accent/50 rounded-md transition-colors">
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-destructive" />
                    {!collapsed && <span className="text-destructive font-semibold">{isAdmin ? "Админ" : "Редактор"}</span>}
                  </span>
                  {!collapsed && (
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=closed]:-rotate-90" />
                  )}
                </SidebarGroupLabel>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {isAdmin && ADMIN_ONLY_LINKS.map((item) => (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton asChild>
                          <NavLink to={item.url} end className="hover:bg-accent/50 text-sm flex items-center gap-2" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                            <item.icon className="h-4 w-4" />
                            {!collapsed && <span>{item.title}</span>}
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                    {EDITOR_LINKS.map((item) => (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton asChild>
                          <NavLink to={item.url} end className="hover:bg-accent/50 text-sm flex items-center gap-2" activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                            <item.icon className="h-4 w-4" />
                            {!collapsed && <span>{item.title}</span>}
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
