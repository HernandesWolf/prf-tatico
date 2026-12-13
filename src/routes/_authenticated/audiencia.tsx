import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { loadAudienceStats } from "@/lib/audience.functions";
import { canViewAudience, type AudienceWindows } from "@/lib/audience";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/audiencia")({
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw redirect({ to: "/auth", search: { mode: "login", redirect: "/audiencia" } });
    }
    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    if (error || !canViewAudience(roles?.map((entry) => entry.role) ?? [])) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () =>
    pedagogyHead("Audiência", "Quantidade de pessoas que acessam a plataforma (somente admin)."),
  component: AudienciaRoute,
});

function WindowRow({ label, windows }: { label: string; windows: AudienceWindows }) {
  const cells: Array<[string, number]> = [
    ["Últimas 24h", windows.last24h],
    ["Últimos 7 dias", windows.last7d],
    ["Últimos 30 dias", windows.last30d],
  ];
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </h2>
      <div className="mt-4 grid grid-cols-3 gap-4">
        {cells.map(([period, value]) => (
          <div key={period}>
            <p className="font-display text-3xl font-bold tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{period}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function AudienciaRoute() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["audience-stats"],
    queryFn: () => loadAudienceStats(),
    staleTime: 60_000,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Somente admin
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Audiência da plataforma
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Quantas pessoas estão na plataforma e quantas estão realmente estudando. Só você vê esta
          página.
        </p>
      </header>

      {isLoading && <p className="text-sm text-muted-foreground">Carregando números…</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar a audiência agora. Tente recarregar a página.
        </p>
      )}

      {data && (
        <>
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              Usuários cadastrados
            </h2>
            <p className="font-display mt-3 text-5xl font-bold tabular-nums">{data.totalUsers}</p>
            <p className="mt-1 text-xs text-muted-foreground">Total desde o lançamento</p>
          </section>

          <WindowRow label="Novos cadastros" windows={data.newUsers} />
          <WindowRow label="Usuários ativos (estudaram)" windows={data.activeUsers} />

          <p className="text-xs leading-relaxed text-muted-foreground">
            Como contamos: cadastrados vêm dos perfis criados; ativos são pessoas distintas que
            registraram sessão de estudo, responderam questão, enviaram redação ou revisaram
            flashcards no período. Visitas de quem só abre o site sem conta ainda não são medidas.
          </p>
        </>
      )}
    </div>
  );
}
