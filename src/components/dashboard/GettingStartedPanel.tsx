import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  checklistProgress,
  METRIC_EXPLANATIONS,
  type GettingStartedStep,
} from "@/lib/dashboard-guide";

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
        <div className="text-right">
          <p className="font-tabular text-xl font-semibold text-foreground">
            {progress.done}/{progress.total}
          </p>
          <p className="text-xs text-muted-foreground">passos concluídos</p>
        </div>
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
              className={`flex flex-col gap-3 py-4 sm:flex-row sm:items-center ${
                isNext && !step.done ? "-mx-3 rounded-xl bg-primary/5 px-3" : ""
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
              {!step.done && (
                <Button
                  asChild
                  size="sm"
                  variant={isNext ? "default" : "outline"}
                  className="shrink-0"
                >
                  <Link to={step.ctaRoute}>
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
          <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {Object.values(METRIC_EXPLANATIONS).map((metric) => (
              <div key={metric.title}>
                <dt className="text-[13px] font-medium text-foreground">{metric.title}</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {metric.text}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
