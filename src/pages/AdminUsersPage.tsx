import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserDetailsModal } from "@/components/admin/UserDetailsModal";
import {
  ArrowLeft, Lock, Loader2, Shield, ShieldCheck, User, Search,
  ArrowUpDown, ArrowUp, ArrowDown, Users, Activity, BookOpen, ClipboardList,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";

type SortField = "display_name" | "email" | "role" | "created_at" | "last_sign_in_at" | "last_activity_at" | "lessons_completed" | "hw_submitted" | "hw_checked" | "is_active";
type SortDir = "asc" | "desc";

type AdminUser = {
  id: string;
  display_name: string;
  email: string;
  role: string;
  account_status: string;
  created_at: string;
  last_sign_in_at: string | null;
  last_activity_at: string | null;
  lessons_completed: number;
  lessons_started: number;
  sections_started: number;
  hw_submitted: number;
  hw_checked: number;
  is_active: boolean;
};

const ROLE_CONFIG: Record<string, { label: string; variant: "destructive" | "default" | "secondary" | "outline" }> = {
  admin: { label: "Админ", variant: "destructive" },
  editor: { label: "Редактор", variant: "default" },
  moderator: { label: "Модератор", variant: "outline" },
  user: { label: "Ученик", variant: "secondary" },
};

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
}

function formatShortDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

export default function AdminUsersPage() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useUserRole();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [activityFilter, setActivityFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-users-list"],
    enabled: !!user && isAdmin,
    queryFn: async () => {
      const res = await supabase.functions.invoke("admin-users", {
        body: { action: "list" },
      });
      if (res.error) throw res.error;
      return res.data.users as AdminUser[];
    },
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const filtered = useMemo(() => {
    let list = users ?? [];

    if (search) {
      const q = search.toLowerCase();
      list = list.filter((u) =>
        u.display_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.includes(q)
      );
    }

    if (roleFilter !== "all") {
      list = list.filter((u) => u.role === roleFilter);
    }

    if (activityFilter === "active") {
      list = list.filter((u) => u.is_active);
    } else if (activityFilter === "inactive") {
      list = list.filter((u) => !u.is_active);
    }

    list = [...list].sort((a, b) => {
      let av: any = a[sortField];
      let bv: any = b[sortField];
      if (av === null || av === undefined) av = "";
      if (bv === null || bv === undefined) bv = "";
      if (typeof av === "boolean") { av = av ? 1 : 0; bv = bv ? 1 : 0; }
      if (typeof av === "number") return sortDir === "asc" ? av - bv : bv - av;
      return sortDir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });

    return list;
  }, [users, search, roleFilter, activityFilter, sortField, sortDir]);

  const stats = useMemo(() => {
    const list = users ?? [];
    return {
      total: list.length,
      active: list.filter((u) => u.is_active).length,
      admins: list.filter((u) => u.role === "admin").length,
      editors: list.filter((u) => u.role === "editor").length,
    };
  }, [users]);

  if (authLoading || roleLoading) {
    return <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">Загрузка...</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <Lock className="h-10 w-10 text-muted-foreground opacity-40" />
        <p className="text-lg font-medium text-foreground">Доступ запрещён</p>
        <p className="text-sm text-muted-foreground">Управление пользователями доступно только администраторам</p>
        <Link to="/course"><Button variant="outline">На главную</Button></Link>
      </div>
    );
  }

  return (
    <div className="w-full py-6 px-4 sm:px-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/admin/lessons">
            <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Управление пользователями</h1>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatsCard icon={Users} label="Всего" value={stats.total} loading={usersLoading} />
        <StatsCard icon={Activity} label="Активных" value={stats.active} loading={usersLoading} />
        <StatsCard icon={ShieldCheck} label="Админов" value={stats.admins} loading={usersLoading} />
        <StatsCard icon={Shield} label="Редакторов" value={stats.editors} loading={usersLoading} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Поиск по имени или email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Роль" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все роли</SelectItem>
            <SelectItem value="admin">Админы</SelectItem>
            <SelectItem value="editor">Редакторы</SelectItem>
            <SelectItem value="user">Ученики</SelectItem>
          </SelectContent>
        </Select>
        <Select value={activityFilter} onValueChange={setActivityFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Активность" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все</SelectItem>
            <SelectItem value="active">Активные</SelectItem>
            <SelectItem value="inactive">Неактивные</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="outline" className="text-xs shrink-0">
          {filtered.length} из {users?.length ?? 0}
        </Badge>
      </div>

      {/* Table */}
      {usersLoading ? (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-auto" style={{ maxHeight: "calc(100vh - 320px)" }}>
          <table className="w-full text-sm" style={{ minWidth: 1100 }}>
            <thead className="sticky top-0 z-20 bg-card border-b">
              <tr>
                <SortableHeader field="display_name" label="Пользователь" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="sticky left-0 z-30 bg-card min-w-[200px]" />
                <SortableHeader field="email" label="Email" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[180px]" />
                <SortableHeader field="role" label="Роль" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[100px]" />
                <SortableHeader field="created_at" label="Регистрация" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[110px]" />
                <SortableHeader field="last_sign_in_at" label="Посл. вход" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[110px]" />
                <SortableHeader field="lessons_completed" label="Уроков" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[80px] text-center" />
                <SortableHeader field="hw_submitted" label="ДЗ отпр." sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[80px] text-center" />
                <SortableHeader field="hw_checked" label="ДЗ пров." sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[80px] text-center" />
                <SortableHeader field="last_activity_at" label="Посл. актив." sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[110px]" />
                <SortableHeader field="is_active" label="Статус" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="min-w-[90px]" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="text-center text-muted-foreground py-12">Пользователи не найдены</td>
                </tr>
              )}
              {filtered.map((u) => {
                const rc = ROLE_CONFIG[u.role] ?? ROLE_CONFIG.user;
                const isSelf = u.id === user.id;
                return (
                  <tr
                    key={u.id}
                    className="border-b border-border/50 hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => { setSelectedUserId(u.id); setModalOpen(true); }}
                  >
                    <td className="p-3 sticky left-0 z-10 bg-card">
                      <div>
                        <p className="font-medium text-foreground text-sm truncate max-w-[180px]">
                          {u.display_name}
                          {isSelf && <span className="text-xs text-muted-foreground ml-1">(вы)</span>}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono">{u.id.slice(0, 8)}…</p>
                      </div>
                    </td>
                    <td className="p-3 text-sm text-foreground truncate max-w-[200px]">{u.email}</td>
                    <td className="p-3"><Badge variant={rc.variant} className="text-xs">{rc.label}</Badge></td>
                    <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">{formatShortDate(u.created_at)}</td>
                    <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">{formatShortDate(u.last_sign_in_at)}</td>
                    <td className="p-3 text-center text-sm font-medium text-foreground">{u.lessons_completed}</td>
                    <td className="p-3 text-center text-sm font-medium text-foreground">{u.hw_submitted}</td>
                    <td className="p-3 text-center text-sm font-medium text-foreground">{u.hw_checked}</td>
                    <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">{formatShortDate(u.last_activity_at)}</td>
                    <td className="p-3">
                      {u.account_status === "blocked" ? (
                        <Badge variant="destructive" className="text-[10px]">Заблокирован</Badge>
                      ) : u.is_active ? (
                        <Badge variant="default" className="text-[10px]">Активен</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">Неактивен</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <UserDetailsModal userId={selectedUserId} open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  );
}

function SortableHeader({ field, label, sortField, sortDir, onSort, className = "" }: {
  field: SortField; label: string; sortField: SortField; sortDir: SortDir; onSort: (f: SortField) => void; className?: string;
}) {
  const active = sortField === field;
  return (
    <th
      className={`p-3 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap cursor-pointer select-none hover:text-foreground transition-colors ${className}`}
      onClick={() => onSort(field)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active ? (
          sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-30" />
        )}
      </span>
    </th>
  );
}

function StatsCard({ icon: Icon, label, value, loading }: { icon: any; label: string; value: number; loading: boolean }) {
  return (
    <div className="p-4 rounded-xl border bg-card flex items-center gap-3">
      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        {loading ? <Skeleton className="h-6 w-10" /> : <p className="text-xl font-bold text-foreground">{value}</p>}
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
