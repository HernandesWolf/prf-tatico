import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bot } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildMentorRecommendations } from "@/lib/mentor";
import { pedagogyMetricsQueryOptions, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import {
  editalItemsQueryOptions,
  editalProgressQueryOptions,
  profileQueryOptions,
  studySessionsQueryOptions,
} from "@/lib/queries";
import { calculateReadinessMetrics, computeNextStrategicAction } from "@/lib/readiness-engine";

const PRIORITY_LABEL = {
  critica: "Prioridade máxima",
  alta: "Prioridade alta",
  media: "Prioridade média",
} as const;

export function MentorPage() {
  const { data: profile } = useQuery(profileQueryOptions());
  const activeEditalCode = profile?.active_edital_code || "PRF-2027-BASE";
  const { data: items = [] } = useQuery(editalItemsQueryOptions(activeEditalCode));
  const { data: progressList = [] } = useQuery(editalProgressQueryOptions());
  const { data: sessions = [] } = useQuery(studySessionsQueryOptions());
  const { data: metrics, isPending: metricsPending } = useQuery(pedagogyMetricsQueryOptions());
  const { data: pedagogy } = useQuery(pedagogyQueryOptions());

  const readiness = useMemo(
    () =>
      calculateReadinessMetrics({
        items,
        progressList,
        sessions,
        weeklyHoursGoal: Number(profile?.weekly_hours_goal ?? 20),
        availableDaysCount: profile?.available_days?.length ?? 5,
      }),
    [items, progressList, sessions, profile],
  );
  const nextAction = useMemo(
    () =>
      computeNextStrategicAction({
        onboardingCompleted: Boolean(profile?.onboarding_completed),
        weakSubjects: profile?.weak_subjects ?? [],
        items,
        progressList,
        sessionsCount: sessions.length,
      }),
    [profile, items, progressList, sessions.length],
  );
  const recommendations = useMemo(
    () =>
      metrics
        ? buildMentorRecommendations({
            readiness,
            metrics,
            errors: pedagogy?.errors ?? [],
            nextAction,
          })
        : [],
    [readiness, metrics, pedagogy, nextAction],
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="font-tabular text-xs text-primary">SEU PRÓXIMO PASSO</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold">
          <Bot className="h-7 w-7 text-primary" /> Seu próximo passo
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          A gente olha o que você já estudou e mostra o próximo passo, sempre explicando o porquê.
          Nada aqui é inventado: se o número não existe no seu histórico, a recomendação não
          aparece.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-4">
        {(
          [
            {
              label: "Quanto você já avançou",
              value: `${readiness.readinessScore}`,
              to: "/dashboard",
              action: "Ver sua evolução",
            },
            {
              label: "Matérias que você já viu",
              value: `${readiness.coveragePct}%`,
              to: "/edital",
              action: "Ver o que cai na prova",
            },
            {
              label: "Acertos nas questões",
              value: metrics?.accuracy === null || !metrics ? "—" : `${metrics.accuracy}%`,
              to: "/questoes",
              action: "Treinar questões",
            },
            {
              label: "Revisões para fazer",
              value: `${metrics?.dueCards ?? 0}`,
              to: "/revisoes",
              action: "Revisar agora",
            },
          ] as const
        ).map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            aria-label={`${stat.label}: ${stat.value}. ${stat.action}`}
            className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Card className="h-full transition-colors group-hover:border-primary/60">
              <CardContent className="pt-6">
                <p className="font-tabular text-3xl font-bold text-primary">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                  {stat.action}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {metricsPending ? (
        <p className="text-sm text-muted-foreground" role="status">
          Carregando seu estudo…
        </p>
      ) : (
        <div className="space-y-4">
          {recommendations.map((entry) => (
            <Card
              key={entry.title}
              className="relative transition-colors hover:border-primary/60 focus-within:border-primary/60"
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">{entry.title}</CardTitle>
                  <Badge variant={entry.priority === "critica" ? "default" : "secondary"}>
                    {PRIORITY_LABEL[entry.priority]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>
                  <span className="font-medium">Por quê:</span>{" "}
                  <span className="text-muted-foreground">{entry.evidence}</span>
                </p>
                <p className="text-muted-foreground">{entry.action}</p>
                <Button asChild size="sm">
                  <Link
                    to={entry.route}
                    aria-label={`${entry.ctaLabel} — ${entry.title}`}
                    className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
                  >
                    {entry.ctaLabel}
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
