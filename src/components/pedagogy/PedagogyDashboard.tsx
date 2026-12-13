import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { calculatePedagogyMetrics } from "@/lib/readiness-engine";
export function PedagogyDashboard() {
  const { data, isPending, isError, refetch } = useQuery(pedagogyQueryOptions());
  if (isPending)
    return <p className="text-xs text-muted-foreground">Carregando estudos pedagógicos…</p>;
  if (isError)
    return (
      <div className="flex items-center gap-3 text-sm text-destructive">
        Não foi possível carregar os estudos.
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  const m = calculatePedagogyMetrics(data);
  return (
    <section className="grid gap-2 sm:grid-cols-3 sm:gap-6">
      {[
        {
          label: "Questões disponíveis para treinar",
          value: data.questions.length,
          to: "/questoes" as const,
          detail: `Você respondeu ${m.answered} · ${m.accuracy === null ? "taxa de acertos aparece após o primeiro treino" : `${m.accuracy}% de acertos`}`,
        },
        {
          label: "Caderno de erros",
          value: m.openErrors,
          to: "/erros" as const,
          detail: `${m.recurringErrors} erros repetidos em aberto — revisar aqui evita perder o mesmo ponto de novo`,
        },
        {
          label: "Flashcards para revisar hoje",
          value: m.dueCards,
          to: "/revisoes" as const,
          detail: `${m.reviewed} revisões já concluídas`,
        },
      ].map((x) => (
        <Link
          key={x.to}
          to={x.to}
          className="group block space-y-1.5 rounded-xl px-3 py-3 transition-colors hover:bg-muted/40 sm:px-4"
        >
          <p className="text-xs text-muted-foreground">{x.label}</p>
          <p className="font-tabular text-xl font-semibold text-foreground">{x.value}</p>
          <p className="text-xs text-muted-foreground">{x.detail}</p>
          <span className="inline-flex items-center gap-1 pt-1 text-[13px] font-medium text-muted-foreground transition-colors group-hover:text-primary">
            Abrir
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      ))}
    </section>
  );
}
