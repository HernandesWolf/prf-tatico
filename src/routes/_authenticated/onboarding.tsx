import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Compass,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { profileQueryOptions, queryKeys } from "@/lib/queries";
import {
  generateInitialStrategy,
  PRF_SUBJECTS,
  type GeneratedInitialStrategy,
} from "@/lib/readiness-engine";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  validateSearch: (search: Record<string, unknown>): { etapa?: 1 | 2 | 3 | 4 } => {
    const etapa = Number(search["etapa"]);
    return etapa === 1 || etapa === 2 || etapa === 3 || etapa === 4 ? { etapa } : {};
  },
  head: () => ({
    meta: [
      { title: "Meu plano — PRF TÁTICO" },
      {
        name: "description",
        content: "Calibre sua disponibilidade e gere sua estratégia inicial PRF.",
      },
      { property: "og:title", content: "Onboarding Estratégico — PRF TÁTICO" },
      { property: "og:description", content: "Planejamento inicial baseado em dados reais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnboardingPage,
});

const WEEK_DAYS = [
  { id: "seg", label: "Seg" },
  { id: "ter", label: "Ter" },
  { id: "qua", label: "Qua" },
  { id: "qui", label: "Qui" },
  { id: "sex", label: "Sex" },
  { id: "sab", label: "Sáb" },
  { id: "dom", label: "Dom" },
];

const STEP_LABELS = ["Como você está hoje", "Seu tempo", "Cada matéria", "Seu plano"];

function OnboardingPage() {
  const { etapa } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery(profileQueryOptions());

  const [step, setStep] = useState<number>(etapa ?? 1);
  const [experienceLevel, setExperienceLevel] = useState<
    "iniciante" | "intermediario" | "avancado"
  >("iniciante");
  const [previousExams, setPreviousExams] = useState("0");
  const [preparationPhase, setPreparationPhase] = useState<"pre_edital" | "pos_edital">(
    "pre_edital",
  );
  const [examDate, setExamDate] = useState("");
  const [objective, setObjective] = useState("Aprovação no próximo concurso da PRF (2027+)");
  const [weeklyHoursGoal, setWeeklyHoursGoal] = useState("20");
  const [availableDays, setAvailableDays] = useState<string[]>([
    "seg",
    "ter",
    "qua",
    "qui",
    "sex",
    "sab",
  ]);
  const [studyMode, setStudyMode] = useState<"ciclos" | "cronograma">("ciclos");
  const [strongSubjects, setStrongSubjects] = useState<string[]>([]);
  const [weakSubjects, setWeakSubjects] = useState<string[]>(["Legislação de Trânsito", "Física"]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    if (
      profile.experience_level === "iniciante" ||
      profile.experience_level === "intermediario" ||
      profile.experience_level === "avancado"
    ) {
      setExperienceLevel(profile.experience_level);
    }
    setPreviousExams(String(profile.previous_exams_count ?? 0));
    if (profile.preparation_phase === "pre_edital" || profile.preparation_phase === "pos_edital") {
      setPreparationPhase(profile.preparation_phase);
    }
    setExamDate(profile.exam_date ?? "");
    if (profile.objective) setObjective(profile.objective);
    setWeeklyHoursGoal(String(profile.weekly_hours_goal ?? 20));
    if (profile.available_days?.length) setAvailableDays(profile.available_days);
    if (profile.study_mode === "ciclos" || profile.study_mode === "cronograma") {
      setStudyMode(profile.study_mode);
    }
    if (profile.strong_subjects) setStrongSubjects(profile.strong_subjects);
    if (profile.weak_subjects?.length) setWeakSubjects(profile.weak_subjects);
  }, [profile]);

  const strategy: GeneratedInitialStrategy = useMemo(
    () =>
      generateInitialStrategy({
        weeklyHoursGoal: Number(weeklyHoursGoal) || 20,
        availableDays,
        experienceLevel,
        studyMode,
        preparationPhase,
        strongSubjects,
        weakSubjects,
      }),
    [
      weeklyHoursGoal,
      availableDays,
      experienceLevel,
      studyMode,
      preparationPhase,
      strongSubjects,
      weakSubjects,
    ],
  );

  function toggleDay(day: string) {
    setAvailableDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day],
    );
  }

  // Nível por disciplina sem mudar o schema: Iniciante -> weakSubjects,
  // Avançado -> strongSubjects, Intermediário -> nenhum dos dois.
  function setSubjectLevel(subject: string, level: "iniciante" | "intermediario" | "avancado") {
    setWeakSubjects((prev) =>
      level === "iniciante"
        ? prev.includes(subject)
          ? prev
          : [...prev, subject]
        : prev.filter((s) => s !== subject),
    );
    setStrongSubjects((prev) =>
      level === "avancado"
        ? prev.includes(subject)
          ? prev
          : [...prev, subject]
        : prev.filter((s) => s !== subject),
    );
  }

  async function handleSaveStrategy() {
    const hoursNum = Number(weeklyHoursGoal);
    if (!Number.isFinite(hoursNum) || hoursNum < 4 || hoursNum > 60) {
      toast.error("Informe entre 4 e 60 horas semanais para manter um plano viável.");
      return;
    }
    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão expirada.");

      const { error } = await supabase
        .from("profiles")
        .update({
          experience_level: experienceLevel,
          previous_exams_count: Math.max(0, Math.round(Number(previousExams) || 0)),
          preparation_phase: preparationPhase,
          exam_date: examDate || null,
          objective: objective.trim() || null,
          weekly_hours_goal: hoursNum,
          available_days: availableDays,
          study_mode: studyMode,
          strong_subjects: strongSubjects,
          weak_subjects: weakSubjects,
          onboarding_completed: true,
          initial_strategy: strategy as unknown as Json,
        })
        .eq("id", user.id);
      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      // No primeiro plano não há aviso: ele cobriria os botões da sessão no celular.
      if (profile?.onboarding_completed) toast.success("Seu plano foi salvo!");
      // Primeiro plano: direto para a sessão curta. Ajustes voltam ao Início.
      navigate({ to: profile?.onboarding_completed ? "/dashboard" : "/estudar" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar estratégia.");
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-tabular text-xs font-medium tracking-[0.18em] text-primary uppercase">
          Onboarding Estratégico · Etapa {step} de 4
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Vamos montar seu estudo
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Coletamos apenas o necessário para gerar uma estratégia inicial realista e revisável.
        </p>
      </div>

      {/* Step progress bar — cada etapa é navegável sem perder o que já foi preenchido */}
      <nav aria-label="Etapas da estratégia" className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setStep(n)}
            aria-current={step === n ? "step" : undefined}
            aria-label={`Ir para a etapa ${n}: ${STEP_LABELS[n - 1]}`}
            className="group cursor-pointer rounded-lg px-1 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              className={cn(
                "block h-1.5 rounded-full transition-colors",
                n <= step ? "bg-primary" : "bg-muted group-hover:bg-primary/40",
              )}
            />
            <span
              className={cn(
                "mt-1.5 hidden text-[11px] sm:block",
                step === n ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              {n}. {STEP_LABELS[n - 1]}
            </span>
          </button>
        ))}
      </nav>

      <div className="rounded-xl border border-border bg-card p-6 sm:p-7">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <h2 className="font-display text-lg font-semibold">1. Como você está hoje?</h2>

              <div className="space-y-2">
                <Label>Nível atual de preparação</Label>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      ["iniciante", "Iniciante", "Estou começando do zero"],
                      ["intermediario", "Intermediário", "Já estudei um pouco"],
                      ["avancado", "Avançado", "Foco em questões e revisão"],
                    ] as const
                  ).map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={experienceLevel === val}
                      onClick={() => setExperienceLevel(val)}
                      className={cn(
                        "cursor-pointer rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        experienceLevel === val
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40",
                      )}
                    >
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Momento da preparação</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ["pre_edital", "Pré-edital (2027+)"],
                        ["pos_edital", "Pós-edital"],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={preparationPhase === val}
                        onClick={() => setPreparationPhase(val)}
                        className={cn(
                          "cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          preparationPhase === val
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prev-exams">Concursos policiais já realizados</Label>
                  <Input
                    id="prev-exams"
                    type="number"
                    min={0}
                    max={50}
                    value={previousExams}
                    onChange={(e) => setPreviousExams(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="objective">Objetivo principal</Label>
                  <Input
                    id="objective"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="exam-date">Data prevista da prova (opcional)</Label>
                  <Input
                    id="exam-date"
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <h2 className="font-display text-lg font-semibold">2. Quanto tempo você tem?</h2>

              <div className="space-y-1.5">
                <Label htmlFor="weekly-hours">
                  Quantas horas por semana você consegue estudar? (de 4h a 60h)
                </Label>
                <Input
                  id="weekly-hours"
                  type="number"
                  min={4}
                  max={60}
                  step={1}
                  value={weeklyHoursGoal}
                  onChange={(e) => setWeeklyHoursGoal(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Média estimada: {strategy.dailyAverageHours}h por dia disponível.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Dias disponíveis na semana</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((d) => {
                    const active = availableDays.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${active ? "Remover" : "Adicionar"} ${d.label} dos dias disponíveis`}
                        onClick={() => toggleDay(d.id)}
                        className={cn(
                          "font-tabular cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground",
                        )}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Preferência de organização</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      [
                        "ciclos",
                        "Ciclos de Estudo",
                        "Rotação flexível sem perder o fio se um dia atrasar.",
                      ],
                      [
                        "cronograma",
                        "Cronograma Semanal",
                        "Dias fixos por disciplina com rotina previsível.",
                      ],
                    ] as const
                  ).map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={studyMode === val}
                      onClick={() => setStudyMode(val)}
                      className={cn(
                        "cursor-pointer rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        studyMode === val
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40",
                      )}
                    >
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-semibold">
                  3. Seu nível em cada disciplina
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Todo aprovado já foi iniciante em alguma disciplina. Marque seu nível atual — a
                  estratégia transforma nível em evolução.
                </p>
              </div>

              <div className="divide-y divide-border/70">
                {PRF_SUBJECTS.map((s) => {
                  const level = strongSubjects.includes(s.name)
                    ? "avancado"
                    : weakSubjects.includes(s.name)
                      ? "iniciante"
                      : "intermediario";
                  const levels = [
                    {
                      value: "iniciante",
                      label: "Iniciante",
                      activeClass: "border-primary bg-primary/15 text-primary",
                    },
                    {
                      value: "intermediario",
                      label: "Intermediário",
                      activeClass: "border-info bg-info/15 text-info",
                    },
                    {
                      value: "avancado",
                      label: "Avançado",
                      activeClass: "border-success bg-success/15 text-success",
                    },
                  ] as const;
                  return (
                    <div
                      key={s.name}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">{s.name}</p>
                        <p className="font-tabular text-[11px] text-muted-foreground">{s.block}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {levels.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={level === option.value}
                            onClick={() => setSubjectLevel(s.name, option.value)}
                            className={cn(
                              "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              level === option.value
                                ? option.activeClass
                                : "border-border text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                <h2 className="font-display text-lg font-semibold text-foreground">
                  4. Seu plano está pronto
                </h2>
              </div>

              <p className="rounded-lg bg-muted/60 p-4 text-sm leading-relaxed text-foreground">
                {strategy.rationale}
              </p>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border border-border p-3">
                  <span className="font-tabular text-lg font-bold text-primary">
                    {strategy.split.theoryPct}%
                  </span>
                  <span className="block text-xs text-muted-foreground">Teoria</span>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <span className="font-tabular text-lg font-bold text-primary">
                    {strategy.split.questionsPct}%
                  </span>
                  <span className="block text-xs text-muted-foreground">Questões</span>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <span className="font-tabular text-lg font-bold text-primary">
                    {strategy.split.revisionPct}%
                  </span>
                  <span className="block text-xs text-muted-foreground">Revisão</span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs text-muted-foreground">
                  Toque numa disciplina para ajustar seu nível na etapa 3 — a distribuição se
                  recalcula na hora, sem perder o restante da calibragem.
                </p>
                <div className="divide-y divide-border/70 rounded-lg border border-border">
                  {strategy.allocations.map((alloc) => (
                    <button
                      key={alloc.subject}
                      type="button"
                      onClick={() => setStep(3)}
                      aria-label={`Ajustar o nível de ${alloc.subject} na etapa 3`}
                      className="group flex w-full cursor-pointer flex-col justify-between gap-1 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-foreground">
                          {alloc.subject}
                        </span>
                        <span className="block text-xs text-muted-foreground">{alloc.focus}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="font-tabular rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                          {alloc.weeklyHours}h/sem
                        </span>
                        <span className="font-tabular text-[11px] text-muted-foreground uppercase">
                          {alloc.priority}
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-7 flex items-center justify-between border-t border-border pt-5">
          <Button
            type="button"
            variant="ghost"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Voltar
          </Button>

          {step < 4 ? (
            <Button type="button" onClick={() => setStep((s) => Math.min(4, s + 1))}>
              Próxima etapa
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" disabled={saving} onClick={handleSaveStrategy}>
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Salvar e ativar estratégia
            </Button>
          )}
        </div>
      </div>

      {profile?.onboarding_completed && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Compass className="h-3.5 w-3.5 text-primary" />
          Você já possui uma estratégia ativa. Salvar aqui atualizará sua distribuição mantendo todo
          o histórico de estudos.
        </div>
      )}
    </div>
  );
}
