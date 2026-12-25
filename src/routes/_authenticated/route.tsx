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
import { BarChart3, BookOpen, ChevronDown, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { QuickSearch } from "@/components/QuickSearch";
import { NAV_MORE_GROUPS, NAV_PRIMARY } from "@/lib/navigation";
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

function AuthenticatedLayout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const inMoreSection = NAV_MORE_GROUPS.some((group) =>
    group.items.some((item) => item.to === pathname),
  );
  const showMore = moreOpen || inMoreSection;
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
  const isAdmin = editorialRoles.includes("admin");

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { mode: "login", redirect: undefined }, replace: true });
  }

  const renderSidebar = (withSearch: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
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

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <nav aria-label="Navegação principal" className="space-y-1">
            {NAV_PRIMARY.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-base font-medium transition-colors",
                  pathname === item.to
                    ? "bg-primary/15 text-primary"
                    : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span className="min-w-0 break-words">{item.label}</span>
              </Link>
            ))}

            <button
              type="button"
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={showMore}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <ChevronDown
                className={cn("h-5 w-5 shrink-0 transition-transform", showMore && "rotate-180")}
              />
              <span>Ver mais</span>
            </button>

            {showMore && (
              <div className="space-y-4 pt-1">
                {withSearch && <QuickSearch />}
                {NAV_MORE_GROUPS.map((group) => (
                  <div key={group.label} className="space-y-0.5">
                    <p className="px-3 pt-1 pb-1.5 text-sm font-bold tracking-wide text-muted-foreground uppercase">
                      {group.label}
                    </p>
                    {group.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium transition-colors",
                          pathname === item.to
                            ? "bg-primary/15 text-primary"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <item.icon className="h-5 w-5 shrink-0" />
                        <span className="min-w-0 break-words">{item.label}</span>
                      </Link>
                    ))}
                  </div>
                ))}
                {isAdmin && (
                  <Link
                    to="/audiencia"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium transition-colors",
                      pathname === "/audiencia"
                        ? "bg-primary/15 text-primary"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <BarChart3 className="h-4 w-4 shrink-0" />
                    <span>Audiência</span>
                  </Link>
                )}
                {canManageEditorial && (
                  <Link
                    to="/editorial"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium transition-colors",
                      pathname === "/editorial"
                        ? "bg-primary/15 text-primary"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Central Editorial</span>
                  </Link>
                )}
              </div>
            )}
          </nav>
        </div>
      </div>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 rounded-lg bg-sidebar-accent/70 px-3 py-2.5">
          <p className="text-sm leading-snug font-semibold break-words text-foreground">
            {profile?.full_name || "Candidato"}
          </p>
          <p className="text-sm text-muted-foreground">Seu estudo para a PRF</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="flex-1 justify-start gap-2 text-sm text-muted-foreground hover:text-destructive"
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
        <div className="sticky top-0 h-dvh">{renderSidebar(true)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-sidebar-border shadow-xl">
            {renderSidebar(false)}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md lg:hidden">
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

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>

        <footer className="border-t border-border/60 px-4 py-3 text-center text-[13px] leading-relaxed text-muted-foreground">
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
