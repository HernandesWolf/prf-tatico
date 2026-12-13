import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ChevronRight, Circle, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  checklistProgress,
  METRIC_EXPLANATIONS,
  type GettingStartedStep,
  type MetricExplanationKey,
} from "@/lib/dashboard-guide";

/** Cada número do glossário leva à tela onde ele vira ação. */
const METRIC_ROUTES: Record<
  MetricExplanationKey,
  {
    to: "/mentor" | "/perfil" | "/edital" | "/questoes" | "/onboarding" | "/revisoes";
    action: string;
  }
> = {
  prontidao: { to: "/mentor", action: "Ver recomendações do Mentor" },
  horas: { to: "/perfil", action: "Ajustar sua meta semanal" },
  cobertura: { to: "/edital", action: "Ver tópicos do edital" },
  dominio: { to: "/edital", action: "Ver tópicos do edital" },
  acertos: { to: "/questoes", action: "Treinar questões" },
  consistencia: { to: "/onboarding", action: "Ajustar sua rotina de estudo" },
  vulneraveis: { to: "/edital", action: "Ver itens para fortalecer" },
  revisoes: { to: "/revisoes", action: "Fazer suas revisões" },
};

interface GettingStartedPanelProps {
  firstName: string;
  steps: GettingStartedStep[];
  /** "full" para usuário novo; "compact" para quem já começou. */
  variant: "full" | "compact";
}

/**
 * Painel de primeiros passos do dashboard de evolução.
 * Usuário novo vê boas-vindas + checklist + glossário das métricas,
 * em vez de gráficos zerados. Quem já começou vê só o checklist.
 */
export function GettingStartedPanel({ firstName, steps, variant }: GettingStartedPanelProps) {
  const progress = checklistProgress(steps);
  const nextStep = steps.find((s) => !s.done);

  return (
    <section
      aria-label="Primeiros passos"
      className="rounded-2xl border border-border/60 bg-card p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Compass className="h-3.5 w-3.5 text-primary" />
            Primeiros passos
          </span>
          <h2 className="font-display mt-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {variant === "full"
              ? `Bem-vindo${firstName ? `, ${firstName}` : ""}! Sua evolução começa aqui`
              : "Você já começou — faltam poucos passos"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {variant === "full"
              ? "Esta tela mostra sua evolução rumo à prova da PRF. Como você ainda não registrou estudos, os números começam em zero — isso é normal e não é uma nota. Siga os passos abaixo e veja cada indicador nascer."
              : "Complete os passos restantes para sua evolução ficar completa e confiável."}
          </p>
        </div>
        {nextStep ? (
          <Link
            to={nextStep.ctaRoute}
            aria-label={`${progress.done} de ${progress.total} passos concluídos. Continuar: ${nextStep.title}`}
            className="group rounded-xl px-2 py-1 text-right transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <p className="font-tabular text-xl font-semibold text-foreground">
              {progress.done}/{progress.total}
            </p>
            <p className="text-xs text-muted-foreground">passos concluídos</p>
            <p className="mt-1 flex items-center justify-end gap-1 text-xs font-medium text-primary">
              Continuar
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </p>
          </Link>
        ) : (
          <div className="text-right">
            <p className="font-tabular text-xl font-semibold text-foreground">
              {progress.done}/{progress.total}
            </p>
            <p className="text-xs text-muted-foreground">passos concluídos</p>
          </div>
        )}
      </div>

      <div
        className="mt-6 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={progress.pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progresso dos primeiros passos: ${progress.pct}%`}
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${progress.pct}%` }}
        />
      </div>

      <ol className="mt-2 divide-y divide-border/50">
        {steps.map((step) => {
          const isNext = nextStep?.id === step.id;
          return (
            <li
              key={step.id}
              className={`relative -mx-3 flex flex-col gap-3 rounded-xl px-3 py-4 transition-colors sm:flex-row sm:items-center ${
                isNext && !step.done ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/40"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      step.done ? "text-muted-foreground line-through" : "text-foreground"
                    }`}
                  >
                    {step.title}
                    {isNext && (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary no-underline">
                        Próximo passo
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </div>
              {step.done ? (
                <Button asChild size="sm" variant="ghost" className="shrink-0">
                  <Link
                    to={step.ctaRoute}
                    aria-label={`Revisitar passo concluído: ${step.title}`}
                    className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
                  >
                    Revisitar
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button
                  asChild
                  size="sm"
                  variant={isNext ? "default" : "outline"}
                  className="shrink-0"
                >
                  <Link
                    to={step.ctaRoute}
                    aria-label={`${step.ctaLabel} — ${step.title}`}
                    className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
                  >
                    {step.ctaLabel}
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              )}
            </li>
          );
        })}
      </ol>

      {variant === "full" && (
        <div className="mt-8 border-t border-border/50 pt-6">
          <h3 className="font-display text-sm font-semibold tracking-tight">
            O que cada número desta tela significa
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Sem jargão: é isto que você vai acompanhar conforme estuda.
          </p>
          <div className="mt-5 grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {(
              Object.entries(METRIC_EXPLANATIONS) as Array<
                [MetricExplanationKey, (typeof METRIC_EXPLANATIONS)[MetricExplanationKey]]
              >
            ).map(([key, metric]) => (
              <Link
                key={key}
                to={METRIC_ROUTES[key].to}
                aria-label={`${metric.title}. ${METRIC_ROUTES[key].action}`}
                className="group -mx-2 block rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex items-center justify-between gap-2 text-[13px] font-medium text-foreground">
                  {metric.title}
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {metric.text}
                </span>
                <span className="mt-1.5 block text-xs font-medium text-primary">
                  {METRIC_ROUTES[key].action}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
