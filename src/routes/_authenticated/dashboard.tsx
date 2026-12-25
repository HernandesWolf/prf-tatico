import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crosshair,
  Flame,
  Info,
  Loader2,
  Target,
  Trash2,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { GettingStartedPanel } from "@/components/dashboard/GettingStartedPanel";
import { LogStudySessionDialog } from "@/components/LogStudySessionDialog";
import { PedagogyDashboard } from "@/components/pedagogy/PedagogyDashboard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  editalItemsQueryOptions,
  editalProgressQueryOptions,
  profileQueryOptions,
  queryKeys,
  studySessionsQueryOptions,
} from "@/lib/queries";
import {
  buildGettingStartedChecklist,
  classifyDashboardStage,
  METRIC_EXPLANATIONS,
} from "@/lib/dashboard-guide";
import { calculateReadinessMetrics, computeNextStrategicAction } from "@/lib/readiness-engine";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Início — PRF TÁTICO" },
      { name: "description", content: "Painel tático de indicadores reais de preparação PRF." },
      { property: "og:title", content: "Início — PRF TÁTICO" },
      { property: "og:description", content: "Telemetria real da sua preparação para a PRF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function formatHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const SESSION_TYPE_LABELS: Record<string, string> = {
  teoria: "Teoria",
  questoes: "Questões",
  revisao: "Revisão",
  lei_seca: "Lei Seca",
  simulado: "Simulado",
};

function DashboardPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: profile, isLoading: loadingProfile } = useQuery(profileQueryOptions());
  const activeEditalCode = profile?.active_edital_code || "PRF-2027-BASE";
  const { data: items = [], isLoading: loadingItems } = useQuery(
    editalItemsQueryOptions(activeEditalCode),
  );
  const { data: progressList = [], isLoading: loadingProgress } = useQuery(
    editalProgressQueryOptions(),
  );
  const { data: sessions = [], isLoading: loadingSessions } = useQuery(studySessionsQueryOptions());

  const metrics = useMemo(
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

  const guideInput = useMemo(() => {
    const subjectsTouched = metrics.subjectBreakdowns.filter(
      (s) => s.coveredItems > 0 || s.questionsAnswered > 0,
    ).length;
    return {
      onboardingCompleted: Boolean(profile?.onboarding_completed),
      sessionsCount: sessions.length,
      totalQuestions: metrics.totalQuestions,
      coveredItems: metrics.coveredItems,
      subjectsTouched,
      totalSubjects: metrics.subjectBreakdowns.length,
    };
  }, [metrics, profile, sessions.length]);

  const stage = classifyDashboardStage(guideInput);
  const checklist = useMemo(() => buildGettingStartedChecklist(guideInput), [guideInput]);
  const firstName = profile?.full_name?.split(" ")[0] || "";

  const last14DaysChart = useMemo(() => {
    const now = new Date();
    const days: Array<{ label: string; key: string; minutes: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      days.push({ label, key, minutes: 0 });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const s of sessions) {
      const key = new Date(s.studied_at).toISOString().slice(0, 10);
      const bucket = byKey.get(key);
      if (bucket) bucket.minutes += s.duration_minutes;
    }
    return days.map((d) => ({
      dia: d.label,
      horas: Math.round((d.minutes / 60) * 10) / 10,
    }));
  }, [sessions]);

  const subjectChartData = useMemo(
    () =>
      metrics.subjectBreakdowns.slice(0, 8).map((s) => ({
        subject: s.subject,
        disciplina: s.subject.length > 16 ? `${s.subject.slice(0, 15)}…` : s.subject,
        cobertura: s.coveragePct,
        dominio: s.masteryPct,
      })),
    [metrics.subjectBreakdowns],
  );

  async function handleDeleteSession(id: string) {
    setDeletingId(id);
    try {
      const { error } = await supabase.from("study_sessions").delete().eq("id", id);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: queryKeys.studySessions });
      toast.success("Sessão removida.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir sessão.");
    } finally {
      setDeletingId(null);
    }
  }

  const loading = loadingProfile || loadingItems || loadingProgress || loadingSessions;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const strokeDashoffset = 251.2 - (251.2 * metrics.readinessScore) / 100;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Olá{firstName ? `, ${firstName}` : ""}. Você está no caminho.
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          Um pouco todo dia, na ordem certa. A gente mostra o próximo passo.
        </p>
      </div>

      {stage !== "ativo" && (
        <GettingStartedPanel
          firstName={firstName}
          steps={checklist}
          variant={stage === "novo" ? "full" : "compact"}
        />
      )}


      {/* Next Strategic Action + Readiness Gauge */}
      {stage !== "novo" && (
        <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col justify-between rounded-2xl border border-primary/25 bg-primary/[0.03] p-6 sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <Crosshair className="h-3.5 w-3.5 text-primary" />
                  Seu estudo de hoje
                </span>
              </div>

              <h2 className="font-display mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {nextAction.title}
              </h2>
              {nextAction.subject && (
                <Link
                  to="/questoes"
                  search={{ disciplina: nextAction.subject }}
                  aria-label={`Praticar questões de ${nextAction.subject} nas Questões`}
                  className="group font-tabular mt-1 inline-flex items-center gap-0.5 rounded text-xs text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {nextAction.subject}
                  {nextAction.topicCode ? ` · ${nextAction.topicCode}` : ""}
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}
              <p className="mt-2.5 max-w-prose text-base leading-relaxed text-muted-foreground">
                {nextAction.justification}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-14 w-full text-lg font-bold sm:w-auto sm:px-10">
                <Link to={nextAction.ctaRoute}>
                  Estudar agora
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <LogStudySessionDialog
                items={items}
                defaultSubject={nextAction.subject}
                triggerLabel="Registrar estudo agora"
                triggerVariant="outline"
              />
            </div>
        </motion.section>
      )}

      {stage !== "novo" && (
        <>
          <section aria-label="Seu estudo em números" className="grid gap-3 sm:grid-cols-3">
            <Link to="/questoes" className="rounded-2xl border border-border/60 bg-card p-5 transition-colors hover:bg-muted/40">
              <p className="font-tabular text-3xl font-bold">{metrics.totalQuestions}</p>
              <p className="mt-1 text-[15px] text-muted-foreground">questões respondidas</p>
            </Link>
            <Link to="/revisoes" className="rounded-2xl border border-border/60 bg-card p-5 transition-colors hover:bg-muted/40">
              <p className="font-tabular text-3xl font-bold">{metrics.activeDaysLast7} {metrics.activeDaysLast7 === 1 ? "dia" : "dias"}</p>
              <p className="mt-1 text-[15px] text-muted-foreground">estudando nos últimos 7 dias</p>
            </Link>
            <Link to="/revisoes" className="rounded-2xl border border-border/60 bg-card p-5 transition-colors hover:bg-muted/40">
              <p className="font-tabular text-3xl font-bold">{metrics.dueReviewsCount}</p>
              <p className="mt-1 text-[15px] text-muted-foreground">revisões esperando por você</p>
            </Link>
          </section>

          <section aria-label="Como você está nas matérias" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-display text-xl font-semibold tracking-tight">Como você está nas matérias</h2>
              <Link to="/edital" className="inline-flex items-center gap-1 text-[15px] font-medium text-primary hover:underline">
                Ver todas as matérias <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            {metrics.subjectBreakdowns.slice(0, 4).map((subject) => (
              <Link
                key={subject.subject}
                to="/questoes"
                search={{ disciplina: subject.subject }}
                aria-label={`Estudar ${subject.subject}: você já viu ${subject.coveragePct}% dos assuntos`}
                className="block rounded-2xl border border-border/60 bg-card p-5 transition-colors hover:bg-muted/40"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="min-w-0 text-lg font-semibold break-words">{subject.subject}</span>
                  <span className="text-[15px] text-muted-foreground">
                    {subject.questionsAnswered > 0
                      ? `${subject.questionsAnswered} questões respondidas`
                      : "Comece pelo básico"}
                  </span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${subject.coveragePct}%` }} />
                </div>
                <p className="mt-2 text-[15px] text-muted-foreground">
                  {subject.coveragePct === 0
                    ? "Você ainda não começou aqui. Um assunto de cada vez."
                    : subject.coveragePct >= 50
                      ? "Você já avançou bem aqui. Continue."
                      : "Bom começo. Continue no seu ritmo."}
                </p>
              </Link>
            ))}
          </section>

          <section className="rounded-2xl border border-border/60 bg-card p-6">
            <h2 className="font-display text-xl font-semibold tracking-tight">Próximo simulado</h2>
            <p className="mt-2 max-w-prose text-base leading-relaxed text-muted-foreground">
              Prova completa com 120 questões, no formato da PRF. Quando você estiver pronto, sem pressa.
            </p>
            <Button asChild variant="outline" size="lg" className="mt-4 h-12 text-base font-semibold">
              <Link to="/simulado">Ver o simulado</Link>
            </Button>
          </section>

          <details className="group rounded-2xl border border-border/60 bg-card">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 text-left text-lg font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">Ver detalhes do meu avanço</span>
              <ChevronRight className="h-5 w-5 transition-transform group-open:rotate-90" />
            </summary>
            <div className="space-y-6 px-4 pb-6 sm:px-6">
              <PedagogyDashboard />
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06 }}
            className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-6 sm:p-7"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Quanto você já avançou
              </span>
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded text-xs text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Info className="h-3.5 w-3.5" />
                    Metodologia
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="font-display">Como calculamos seu avanço</DialogTitle>
                    <DialogDescription>
                      Um número de 0 a 100 calculado só com o que você já estudou aqui. Não é
                      promessa nem garantia de aprovação.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="mt-3 space-y-1 text-sm">
                    {(
                      [
                        {
                          label: "Matérias que você já viu (25%)",
                          value: metrics.readinessComponents.coverageContribution,
                          max: 25,
                          to: "/edital",
                          action: "Ver o que cai na prova",
                        },
                        {
                          label: "Matérias que já fixou (25%)",
                          value: metrics.readinessComponents.masteryContribution,
                          max: 25,
                          to: "/edital",
                          action: "Ver o que cai na prova",
                        },
                        {
                          label: "Acertos nas questões (20%)",
                          value: metrics.readinessComponents.accuracyContribution,
                          max: 20,
                          to: "/questoes",
                          action: "Treinar questões",
                        },
                        {
                          label: "Meta de horas da semana (15%)",
                          value: metrics.readinessComponents.adherenceContribution,
                          max: 15,
                          to: "/perfil",
                          action: "Ajustar sua meta semanal",
                        },
                        {
                          label: "Dias de estudo na semana (15%)",
                          value: metrics.readinessComponents.consistencyContribution,
                          max: 15,
                          to: "/revisoes",
                          action: "Fazer suas revisões",
                        },
                      ] as const
                    ).map((row) => (
                      <Link
                        key={row.label}
                        to={row.to}
                        aria-label={`${row.label}: ${row.value} de ${row.max}. ${row.action}`}
                        className="group -mx-2 flex items-center justify-between gap-3 rounded-lg border-b border-border/60 px-2 py-2 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className="min-w-0 text-muted-foreground">{row.label}</span>
                        <span className="font-tabular flex items-center gap-1 font-semibold text-foreground">
                          {row.value} / {row.max}
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Link
              to="/mentor"
              aria-label={`Indicador de prontidão: ${metrics.readinessScore} de 100. Ver seu próximo passo`}
              className="group my-4 flex flex-col items-center justify-center rounded-2xl py-2 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <div className="relative flex h-32 w-32 items-center justify-center">
                <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    strokeWidth="6"
                    className="stroke-muted"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray="251.2"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                    className="stroke-primary"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="font-tabular text-2xl font-semibold text-foreground">
                    {metrics.readinessScore}
                  </span>
                  <span className="block text-[10px] tracking-wider text-muted-foreground uppercase">
                    de 100
                  </span>
                </div>
              </div>
              <span className="mt-1 flex items-center gap-1 text-xs font-medium text-primary">
                Ver seu próximo passo
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <p className="text-center text-[11px] leading-snug text-muted-foreground">
              {METRIC_EXPLANATIONS.prontidao.text}
            </p>
          </motion.section>

          {/* KPI Strip */}
          <section className="grid overflow-hidden rounded-2xl border border-border/60 bg-card sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="#sessoes-recentes"
              aria-label={`Horas de estudo nos últimos 7 dias: ${formatHours(metrics.weeklyStudyMinutes)}. Ver sessões registradas`}
              className="group block border-border/50 p-5 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:max-lg:odd:border-r max-sm:not-last:border-b sm:max-lg:[&:nth-child(-n+2)]:border-b lg:not-last:border-r sm:p-6"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Horas (7 dias)</span>
                <Clock className="h-4 w-4 text-muted-foreground/70" />
              </div>
              <p className="font-tabular mt-2.5 text-xl font-semibold tracking-tight">
                {formatHours(metrics.weeklyStudyMinutes)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Meta: {profile?.weekly_hours_goal ?? 20}h · {metrics.weeklyAdherencePct}% cumprido
              </p>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/80">
                {METRIC_EXPLANATIONS.horas.text}
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                Ver sessões registradas
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </a>

            <Link
              to="/edital"
              aria-label={`Cobertura ${metrics.coveragePct}%, domínio ${metrics.masteryPct}%. Ver cobertura por tópico no edital`}
              className="group block border-border/50 p-5 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:max-lg:odd:border-r max-sm:not-last:border-b sm:max-lg:[&:nth-child(-n+2)]:border-b lg:not-last:border-r sm:p-6"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Matérias que você já viu × que já fixou</span>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground/70" />
              </div>
              <p className="font-tabular mt-2.5 text-xl font-semibold tracking-tight">
                {metrics.coveragePct}%{" "}
                <span className="text-base font-medium text-muted-foreground">
                  / {metrics.masteryPct}%
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.coveredItems}/{metrics.totalItems} tópicos cobertos ·{" "}
                {metrics.masteredItems} dominados · {guideInput.subjectsTouched}/
                {guideInput.totalSubjects} disciplinas tocadas
              </p>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/80">
                “Já viu” é ter estudado a matéria; “já fixou” é acertar e revisar até guardar na
                memória.
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                Ver o que cai na prova
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>

            <Link
              to="/questoes"
              aria-label={`Questões e acertos: ${metrics.totalCorrect} acertos em ${metrics.totalQuestions} questões. Resolver questões`}
              className="group block border-border/50 p-5 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:max-lg:odd:border-r max-sm:not-last:border-b sm:max-lg:[&:nth-child(-n+2)]:border-b lg:not-last:border-r sm:p-6"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Questões & Acertos</span>
                <Target className="h-4 w-4 text-muted-foreground/70" />
              </div>
              <p className="font-tabular mt-2.5 text-xl font-semibold tracking-tight">
                {metrics.accuracyPct !== null ? `${metrics.accuracyPct}%` : "—"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.totalQuestions > 0
                  ? `${metrics.totalCorrect} acertos em ${metrics.totalQuestions} questões`
                  : "Nenhuma questão registrada ainda"}
              </p>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/80">
                {METRIC_EXPLANATIONS.acertos.text}
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                Resolver questões
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>

            <Link
              to="/revisoes"
              aria-label={`Consistência: ${metrics.activeDaysLast7} dias ativos, ${metrics.dueReviewsCount} revisões vencidas. Ver revisões`}
              className="group block border-border/50 p-5 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:max-lg:odd:border-r max-sm:not-last:border-b sm:max-lg:[&:nth-child(-n+2)]:border-b lg:not-last:border-r sm:p-6"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Seus dias de estudo</span>
                <Flame className="h-4 w-4 text-muted-foreground/70" />
              </div>
              <p className="font-tabular mt-2.5 text-xl font-semibold tracking-tight">
                {metrics.activeDaysLast7}{" "}
                <span className="text-base font-medium text-muted-foreground">dias ativos</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.vulnerableItems} itens para fortalecer · {metrics.dueReviewsCount} revisões
                vencidas
              </p>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground/80">
                {METRIC_EXPLANATIONS.consistencia.text}
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                Ver revisões
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          </section>

          {/* Real Charts */}
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-border/60 bg-card p-5 sm:p-6">
              <h3 className="font-display text-sm font-semibold tracking-tight">
                Seus estudos nos últimos 14 dias
              </h3>
              <p className="text-xs text-muted-foreground">
                Horas efetivamente registradas por dia. Registre sessões para ver sua constância.
              </p>
              {sessions.length === 0 ? (
                <div className="mt-2 flex h-44 flex-col items-center justify-center gap-4 p-6 text-center">
                  <p className="max-w-xs text-sm text-muted-foreground">
                    Ainda sem sessões registradas. Assim que você registrar a primeira, este gráfico
                    mostra seus dias de estudo.
                  </p>
                  <LogStudySessionDialog items={items} triggerLabel="Registrar primeira sessão" />
                </div>
              ) : (
                <div className="mt-4 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={last14DaysChart}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                        strokeOpacity={0.45}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="dia"
                        tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      />
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-popover)",
                          borderColor: "var(--color-border)",
                          borderRadius: "10px",
                          boxShadow: "none",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="horas"
                        name="Horas"
                        fill="var(--color-chart-1)"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              {sessions.length > 0 && (
                <a
                  href="#sessoes-recentes"
                  className="group mt-3 inline-flex items-center gap-1 rounded text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Ver sessões registradas
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </a>
              )}
            </section>

            <section className="rounded-2xl border border-border/60 bg-card p-5 sm:p-6">
              <h3 className="font-display text-sm font-semibold tracking-tight">
                Matérias que você já viu × que já fixou (%)
              </h3>
              <p className="text-xs text-muted-foreground">
                Cobertura: tópicos já estudados. Domínio: tópicos fixados com revisão e acertos.
              </p>
              {metrics.coveredItems > 0 && (
                <p className="mt-1 text-xs font-medium text-primary">
                  Toque numa barra para praticar questões da disciplina.
                </p>
              )}
              {metrics.coveredItems === 0 ? (
                <div className="mt-2 flex h-44 flex-col items-center justify-center gap-4 p-6 text-center">
                  <p className="max-w-xs text-sm text-muted-foreground">
                    Nenhum tópico coberto ainda. Estude o primeiro tópico no edital e este gráfico
                    passa a mostrar seu avanço por disciplina.
                  </p>
                  <Button asChild size="sm">
                    <Link to="/edital">
                      Estudar o primeiro tópico
                      <ArrowRight className="ml-1.5 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="mt-4 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subjectChartData}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                        strokeOpacity={0.45}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="disciplina"
                        tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                        interval={0}
                        angle={-18}
                        textAnchor="end"
                        height={48}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-popover)",
                          borderColor: "var(--color-border)",
                          borderRadius: "10px",
                          boxShadow: "none",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="cobertura"
                        name="Cobertura %"
                        fill="var(--color-chart-3)"
                        radius={[6, 6, 0, 0]}
                        className="cursor-pointer"
                        onClick={(data) => {
                          const subject = (data as { subject?: string })?.subject;
                          if (subject)
                            void navigate({ to: "/questoes", search: { disciplina: subject } });
                        }}
                      />
                      <Bar
                        dataKey="dominio"
                        name="Domínio %"
                        fill="var(--color-chart-2)"
                        radius={[6, 6, 0, 0]}
                        className="cursor-pointer"
                        onClick={(data) => {
                          const subject = (data as { subject?: string })?.subject;
                          if (subject)
                            void navigate({ to: "/questoes", search: { disciplina: subject } });
                        }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              {metrics.coveredItems > 0 && (
                <Link
                  to="/questoes"
                  className="group mt-3 inline-flex items-center gap-1 rounded text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Abrir banco de questões por disciplina
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}
            </section>
          </div>

          {/* Recent Sessions */}
          <section
            id="sessoes-recentes"
            className="scroll-mt-24 rounded-2xl border border-border/60 bg-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold tracking-tight">
                  Seus últimos estudos
                </h3>
                <p className="text-xs text-muted-foreground">
                  Histórico real que alimenta seus indicadores.
                </p>
              </div>
              {metrics.vulnerableItems > 0 && (
                <Link
                  to="/edital"
                  aria-label={`${metrics.vulnerableItems} itens para fortalecer. Ver no edital`}
                  className="group inline-flex items-center gap-1.5 rounded text-xs font-medium text-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {metrics.vulnerableItems} item(ns) para fortalecer
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}
            </div>

            {sessions.length === 0 ? (
              <div className="mt-2 flex flex-col items-center gap-4 p-8 text-center">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Nenhuma sessão registrada até o momento.
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Registre a primeira para começar a acompanhar seu estudo de verdade.
                  </p>
                </div>
                <LogStudySessionDialog items={items} triggerLabel="Registrar primeira sessão" />
              </div>
            ) : (
              <div className="mt-2 divide-y divide-border/50">
                {sessions.slice(0, 8).map((s) => (
                  <div
                    key={s.id}
                    className="-mx-2 flex flex-col justify-between gap-2 rounded-xl px-2 py-3.5 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to="/questoes"
                          search={{ disciplina: s.subject_name }}
                          aria-label={`Praticar questões de ${s.subject_name} nas Questões`}
                          className="group inline-flex items-center gap-0.5 rounded text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          {s.subject_name}
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                        </Link>
                        <span className="rounded-full bg-muted/70 px-2 py-0.5 text-[11px] text-muted-foreground">
                          {SESSION_TYPE_LABELS[s.session_type] ?? s.session_type}
                        </span>
                      </div>
                      {s.notes && (
                        <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-muted-foreground">{s.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="font-tabular font-medium text-foreground">
                        {formatHours(s.duration_minutes)}
                      </span>
                      {s.questions_answered > 0 && (
                        <Link
                          to="/erros"
                          aria-label={`${s.questions_correct} de ${s.questions_answered} acertos em ${s.subject_name}. Abrir caderno de erros para transformar erros em acertos`}
                          className="font-tabular rounded text-muted-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          {s.questions_correct}/{s.questions_answered} acertos
                        </Link>
                      )}
                      <span className="font-tabular text-muted-foreground">
                        {new Date(s.studied_at).toLocaleDateString("pt-BR")}
                      </span>
                      <button
                        type="button"
                        disabled={deletingId === s.id}
                        onClick={() => handleDeleteSession(s.id)}
                        aria-label={`Excluir sessão de ${s.subject_name}`}
                        className="rounded p-1 text-muted-foreground/70 transition-colors hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
