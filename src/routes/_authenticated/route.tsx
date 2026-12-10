import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  BookOpen,
  Compass,
  FileCheck2,
  Gauge,
  Layers,
  Library,
  RefreshCw,
  CircleAlert,
  ClipboardCheck,
  Lock,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
  Timer,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw redirect({
        to: "/auth",
        search: { mode: "login", redirect: location.href },
      });
    }
    return { user };
  },
  component: AuthenticatedLayout,
});

const ACTIVE_NAV = [
  { to: "/dashboard" as const, label: "Central de Comando", icon: Gauge },
  { to: "/edital" as const, label: "Edital Verticalizado", icon: FileCheck2 },
  { to: "/questoes" as const, label: "Banco de Questões", icon: BookOpen },
  { to: "/biblioteca" as const, label: "Biblioteca", icon: Library },
  { to: "/provas" as const, label: "Folha de Respostas", icon: ClipboardCheck },
  { to: "/simulado" as const, label: "Simulado", icon: Timer },
  { to: "/erros" as const, label: "Caderno de Erros", icon: CircleAlert },
  { to: "/flashcards" as const, label: "Flashcards", icon: Layers },
  { to: "/revisoes" as const, label: "Revisão Espaçada", icon: RefreshCw },
  { to: "/onboarding" as const, label: "Estratégia & Ciclo", icon: Compass },
  { to: "/perfil" as const, label: "Perfil & Metas", icon: Settings },
];

const UPCOMING_MODULES = [
  { label: "Mentor IA", phase: "Fase 5" },
];

function AuthenticatedLayout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: profile } = useQuery(profileQueryOptions());
  const { data: editorialRoles = [] } = useQuery({
    queryKey: ["current-user-editorial-roles"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      if (error) return [];
      return data?.map((entry) => entry.role) ?? [];
    },
    staleTime: 60_000,
  });
  const canManageEditorial = editorialRoles.some(
    (role) => role === "admin" || role === "moderator",
  );

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { mode: "login", redirect: undefined }, replace: true });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-sidebar text-sidebar-foreground">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
          <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 py-5">
          <p className="font-tabular px-2.5 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            Operação · Fases 1–2
          </p>
          <nav className="mt-2 space-y-1">
            {ACTIVE_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/15 text-primary"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {canManageEditorial && (
              <Link
                to="/editorial"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  pathname === "/editorial"
                    ? "bg-primary/15 text-primary"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Central Editorial</span>
              </Link>
            )}
          </nav>

          <p className="font-tabular mt-7 px-2.5 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            Próximas Fases
          </p>
          <div className="mt-2 space-y-1">
            {UPCOMING_MODULES.map((mod) => (
              <div
                key={mod.label}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-muted-foreground/75"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-3 w-3 shrink-0 opacity-60" />
                  {mod.label}
                </span>
                <span className="font-tabular text-[10px]">{mod.phase}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 rounded-lg bg-sidebar-accent/70 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-foreground">
            {profile?.full_name || "Candidato"}
          </p>
          <p className="font-tabular truncate text-[11px] text-muted-foreground">
            {profile?.active_edital_code || "PRF-2027-BASE"} · {profile?.weekly_hours_goal ?? 20}
            h/sem
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="flex-1 justify-start gap-2 text-xs text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair da conta
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-sidebar-border shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegação"
              className="rounded-md p-1.5 text-foreground hover:bg-muted"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandMark />
          </div>
          <ThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <footer className="border-t border-border/60 px-6 py-3 text-center text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3 w-3 text-primary" />
            PRF TÁTICO — Plataforma independente sem vínculo oficial com a Polícia Rodoviária
            Federal.
          </span>
        </footer>
      </div>
    </div>
  );
}
