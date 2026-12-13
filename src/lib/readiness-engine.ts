export type EditalItemStatus = "nao_iniciado" | "estudado" | "revisado" | "dominado" | "vulneravel";

export interface EditalItemRecord {
  id: string;
  block_name: string;
  subject_name: string;
  subject_code: string;
  topic_code: string;
  topic_title: string;
  subtopic_title: string | null;
  weight_priority: number;
  display_order: number;
}

export interface UserProgressRecord {
  edital_item_id: string;
  status: EditalItemStatus;
  study_minutes: number;
  questions_answered: number;
  questions_correct: number;
  revisions_count: number;
  last_studied_at: string | null;
  next_review_at: string | null;
  notes: string | null;
  material_reference: string | null;
}

export interface StudySessionRecord {
  id: string;
  edital_item_id: string | null;
  subject_name: string;
  session_type: string;
  duration_minutes: number;
  questions_answered: number;
  questions_correct: number;
  notes: string | null;
  studied_at: string;
}

export interface SubjectBreakdown {
  subject: string;
  block: string;
  totalItems: number;
  coveredItems: number;
  masteredItems: number;
  vulnerableItems: number;
  coveragePct: number;
  masteryPct: number;
  questionsAnswered: number;
  questionsCorrect: number;
  accuracyPct: number | null;
  studyMinutes: number;
}

export interface ReadinessMetrics {
  totalItems: number;
  coveredItems: number;
  masteredItems: number;
  reviewedItems: number;
  vulnerableItems: number;
  dueReviewsCount: number;
  coveragePct: number;
  masteryPct: number;
  totalStudyMinutes: number;
  weeklyStudyMinutes: number;
  weeklyGoalMinutes: number;
  weeklyAdherencePct: number;
  activeDaysLast7: number;
  consistencyPct: number;
  totalQuestions: number;
  totalCorrect: number;
  accuracyPct: number | null;
  readinessScore: number;
  readinessComponents: {
    coverageContribution: number;
    masteryContribution: number;
    accuracyContribution: number;
    adherenceContribution: number;
    consistencyContribution: number;
  };
  subjectBreakdowns: SubjectBreakdown[];
}

export interface StrategicAction {
  title: string;
  category: "onboarding" | "vulnerabilidade" | "revisao" | "cobertura" | "execucao";
  priority: "critica" | "alta" | "media";
  subject?: string;
  topicCode?: string;
  justification: string;
  ctaLabel: string;
  ctaRoute: "/onboarding" | "/edital" | "/dashboard";
}

export interface OnboardingStrategyInput {
  weeklyHoursGoal: number;
  availableDays: string[];
  experienceLevel: "iniciante" | "intermediario" | "avancado";
  studyMode: "ciclos" | "cronograma";
  preparationPhase: "pre_edital" | "pos_edital";
  strongSubjects: string[];
  weakSubjects: string[];
}

export interface StrategyAllocation {
  subject: string;
  block: string;
  weeklyHours: number;
  priority: "critica" | "alta" | "media";
  focus: string;
}

export interface GeneratedInitialStrategy {
  generatedAt: string;
  mode: "ciclos" | "cronograma";
  phase: "pre_edital" | "pos_edital";
  weeklyHours: number;
  dailyAverageHours: number;
  split: {
    theoryPct: number;
    questionsPct: number;
    revisionPct: number;
  };
  allocations: StrategyAllocation[];
  rationale: string;
}

export const PRF_SUBJECTS: Array<{ name: string; block: string; baseWeight: number }> = [
  { name: "Legislação de Trânsito", block: "Bloco II", baseWeight: 3.0 },
  { name: "Língua Portuguesa", block: "Bloco I", baseWeight: 2.4 },
  { name: "Direito Administrativo", block: "Bloco III", baseWeight: 1.8 },
  { name: "Direito Constitucional", block: "Bloco III", baseWeight: 1.7 },
  { name: "Direito Penal", block: "Bloco III", baseWeight: 1.6 },
  { name: "Direito Processual Penal", block: "Bloco III", baseWeight: 1.5 },
  { name: "Legislação Especial", block: "Bloco III", baseWeight: 1.5 },
  { name: "Raciocínio Lógico-Matemático", block: "Bloco I", baseWeight: 1.4 },
  { name: "Física", block: "Bloco I", baseWeight: 1.3 },
  { name: "Informática", block: "Bloco I", baseWeight: 1.2 },
  { name: "Direitos Humanos e Cidadania", block: "Bloco III", baseWeight: 1.0 },
  { name: "Ética e Cidadania", block: "Bloco I", baseWeight: 0.9 },
  { name: "Geopolítica Brasileira", block: "Bloco I", baseWeight: 0.9 },
  { name: "Língua Estrangeira", block: "Bloco I", baseWeight: 0.8 },
];

/**
 * Deterministic readiness and telemetry calculation.
 * Formula (transparent & documented):
 * - 25% Cobertura do Edital (estudado + revisado + dominado)
 * - 25% Domínio Efetivo (itens efetivamente dominados)
 * - 20% Desempenho em Questões (taxa de acerto acumulada)
 * - 15% Cumprimento de Meta Semanal de Horas
 * - 15% Consistência (dias ativos nos últimos 7 dias vs. dias disponíveis)
 *
 * Never represents a scientific prediction of exam approval.
 */
export function calculateReadinessMetrics(params: {
  items: EditalItemRecord[];
  progressList: UserProgressRecord[];
  sessions: StudySessionRecord[];
  weeklyHoursGoal: number;
  availableDaysCount: number;
  now?: Date;
}): ReadinessMetrics {
  const now = params.now ?? new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const progressByItem = new Map<string, UserProgressRecord>();
  for (const p of params.progressList) {
    progressByItem.set(p.edital_item_id, p);
  }

  const totalItems = params.items.length;
  let coveredItems = 0;
  let masteredItems = 0;
  let reviewedItems = 0;
  let vulnerableItems = 0;
  let dueReviewsCount = 0;

  const subjectMap = new Map<
    string,
    {
      subject: string;
      block: string;
      totalItems: number;
      coveredItems: number;
      masteredItems: number;
      vulnerableItems: number;
      questionsAnswered: number;
      questionsCorrect: number;
      studyMinutes: number;
    }
  >();

  for (const item of params.items) {
    const p = progressByItem.get(item.id);
    const status: EditalItemStatus = p?.status ?? "nao_iniciado";

    const isCovered = status === "estudado" || status === "revisado" || status === "dominado";
    const isMastered = status === "dominado";
    const isReviewed = status === "revisado" || status === "dominado";
    const isVulnerable = status === "vulneravel";

    if (isCovered) coveredItems++;
    if (isMastered) masteredItems++;
    if (isReviewed) reviewedItems++;
    if (isVulnerable) vulnerableItems++;

    if (p?.next_review_at && new Date(p.next_review_at) <= now) {
      dueReviewsCount++;
    }

    const existing = subjectMap.get(item.subject_name) ?? {
      subject: item.subject_name,
      block: item.block_name,
      totalItems: 0,
      coveredItems: 0,
      masteredItems: 0,
      vulnerableItems: 0,
      questionsAnswered: 0,
      questionsCorrect: 0,
      studyMinutes: 0,
    };

    existing.totalItems += 1;
    if (isCovered) existing.coveredItems += 1;
    if (isMastered) existing.masteredItems += 1;
    if (isVulnerable) existing.vulnerableItems += 1;
    existing.questionsAnswered += p?.questions_answered ?? 0;
    existing.questionsCorrect += p?.questions_correct ?? 0;
    existing.studyMinutes += p?.study_minutes ?? 0;

    subjectMap.set(item.subject_name, existing);
  }

  let totalStudyMinutes = 0;
  let weeklyStudyMinutes = 0;
  let sessionQuestions = 0;
  let sessionCorrect = 0;
  const activeDayKeys = new Set<string>();

  for (const s of params.sessions) {
    const mins = Math.max(0, s.duration_minutes);
    totalStudyMinutes += mins;
    sessionQuestions += Math.max(0, s.questions_answered);
    sessionCorrect += Math.max(0, Math.min(s.questions_correct, s.questions_answered));

    const d = new Date(s.studied_at);
    if (d >= sevenDaysAgo && d <= now) {
      weeklyStudyMinutes += mins;
      activeDayKeys.add(d.toISOString().slice(0, 10));
    }
  }

  // Prefer session totals if available, fallback to progress totals so nothing is double-counted
  const progressQuestions = params.progressList.reduce((acc, p) => acc + p.questions_answered, 0);
  const progressCorrect = params.progressList.reduce((acc, p) => acc + p.questions_correct, 0);
  const totalQuestions = Math.max(sessionQuestions, progressQuestions);
  const totalCorrect =
    sessionQuestions >= progressQuestions
      ? sessionCorrect
      : Math.min(progressCorrect, totalQuestions);

  const coveragePct = totalItems > 0 ? Math.round((coveredItems / totalItems) * 100) : 0;
  const masteryPct = totalItems > 0 ? Math.round((masteredItems / totalItems) * 100) : 0;
  const accuracyPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null;

  const weeklyGoalMinutes = Math.max(60, Math.round(params.weeklyHoursGoal * 60));
  const weeklyAdherencePct = Math.min(
    100,
    Math.round((weeklyStudyMinutes / weeklyGoalMinutes) * 100),
  );

  const targetDays = Math.max(1, Math.min(7, params.availableDaysCount || 5));
  const activeDaysLast7 = activeDayKeys.size;
  const consistencyPct = Math.min(100, Math.round((activeDaysLast7 / targetDays) * 100));

  const coverageContribution = Math.round(coveragePct * 0.25 * 10) / 10;
  const masteryContribution = Math.round(masteryPct * 0.25 * 10) / 10;
  const accuracyContribution = Math.round((accuracyPct ?? 0) * 0.2 * 10) / 10;
  const adherenceContribution = Math.round(weeklyAdherencePct * 0.15 * 10) / 10;
  const consistencyContribution = Math.round(consistencyPct * 0.15 * 10) / 10;

  const readinessScore = Math.min(
    100,
    Math.round(
      coverageContribution +
        masteryContribution +
        accuracyContribution +
        adherenceContribution +
        consistencyContribution,
    ),
  );

  const subjectBreakdowns: SubjectBreakdown[] = Array.from(subjectMap.values()).map((s) => ({
    ...s,
    coveragePct: s.totalItems > 0 ? Math.round((s.coveredItems / s.totalItems) * 100) : 0,
    masteryPct: s.totalItems > 0 ? Math.round((s.masteredItems / s.totalItems) * 100) : 0,
    accuracyPct:
      s.questionsAnswered > 0 ? Math.round((s.questionsCorrect / s.questionsAnswered) * 100) : null,
  }));

  return {
    totalItems,
    coveredItems,
    masteredItems,
    reviewedItems,
    vulnerableItems,
    dueReviewsCount,
    coveragePct,
    masteryPct,
    totalStudyMinutes,
    weeklyStudyMinutes,
    weeklyGoalMinutes,
    weeklyAdherencePct,
    activeDaysLast7,
    consistencyPct,
    totalQuestions,
    totalCorrect,
    accuracyPct,
    readinessScore,
    readinessComponents: {
      coverageContribution,
      masteryContribution,
      accuracyContribution,
      adherenceContribution,
      consistencyContribution,
    },
    subjectBreakdowns,
  };
}

export function computeNextStrategicAction(params: {
  onboardingCompleted: boolean;
  weakSubjects: string[];
  items: EditalItemRecord[];
  progressList: UserProgressRecord[];
  sessionsCount: number;
  now?: Date;
}): StrategicAction {
  const now = params.now ?? new Date();

  if (!params.onboardingCompleted) {
    return {
      title: "Concluir Diagnóstico e Estratégia Inicial",
      category: "onboarding",
      priority: "critica",
      justification:
        "Seu perfil operacional ainda não foi calibrado. Defina carga horária, dias disponíveis e pontos fracos para gerar seu plano base.",
      ctaLabel: "Iniciar Onboarding Estratégico",
      ctaRoute: "/onboarding",
    };
  }

  const itemMap = new Map(params.items.map((item) => [item.id, item]));
  const progressMap = new Map(params.progressList.map((p) => [p.edital_item_id, p]));

  // 1. Vulnerable items first
  const vulnerable = params.progressList.find((p) => p.status === "vulneravel");
  if (vulnerable) {
    const item = itemMap.get(vulnerable.edital_item_id);
    if (item) {
      return {
        title: `Reforçar ponto vulnerável: ${item.topic_title}`,
        category: "vulnerabilidade",
        priority: "critica",
        subject: item.subject_name,
        topicCode: item.topic_code,
        justification: `Este item de ${item.subject_name} está marcado como vulnerável. Corrigir lacunas críticas antes de avançar evita acúmulo de erros reincidentes.`,
        ctaLabel: "Abrir no Edital Verticalizado",
        ctaRoute: "/edital",
      };
    }
  }

  // 2. Due reviews
  const dueReview = params.progressList.find(
    (p) => p.next_review_at && new Date(p.next_review_at) <= now,
  );
  if (dueReview) {
    const item = itemMap.get(dueReview.edital_item_id);
    if (item) {
      return {
        title: `Executar revisão pendente: ${item.topic_title}`,
        category: "revisao",
        priority: "alta",
        subject: item.subject_name,
        topicCode: item.topic_code,
        justification: `A data de revisão deste tópico de ${item.subject_name} venceu. Revisar no prazo preserva a retenção de longo prazo.`,
        ctaLabel: "Revisar no Edital",
        ctaRoute: "/edital",
      };
    }
  }

  // 3. Highest-priority unstarted item matching weak subjects
  const unstartedWeak = params.items.find(
    (item) =>
      params.weakSubjects.includes(item.subject_name) &&
      (!progressMap.has(item.id) || progressMap.get(item.id)?.status === "nao_iniciado"),
  );
  if (unstartedWeak) {
    return {
      title: `Iniciar tópico prioritário: ${unstartedWeak.topic_title}`,
      category: "cobertura",
      priority: "alta",
      subject: unstartedWeak.subject_name,
      topicCode: unstartedWeak.topic_code,
      justification: `${unstartedWeak.subject_name} foi identificada como disciplina vulnerável no seu diagnóstico e este tópico ainda não foi iniciado.`,
      ctaLabel: "Estudar no Edital",
      ctaRoute: "/edital",
    };
  }

  // 4. Highest-weight unstarted item overall (e.g., Legislação de Trânsito Bloco II)
  const highWeightUnstarted = [...params.items]
    .sort((a, b) => b.weight_priority - a.weight_priority || a.display_order - b.display_order)
    .find(
      (item) => !progressMap.has(item.id) || progressMap.get(item.id)?.status === "nao_iniciado",
    );

  if (highWeightUnstarted) {
    return {
      title: `Avançar em ${highWeightUnstarted.subject_name}: ${highWeightUnstarted.topic_title}`,
      category: "cobertura",
      priority: "alta",
      subject: highWeightUnstarted.subject_name,
      topicCode: highWeightUnstarted.topic_code,
      justification:
        params.sessionsCount === 0
          ? "Registre sua primeira sessão de estudo neste tópico de alta relevância histórica para ativar seus indicadores reais."
          : `Tópico de alta relevância (${highWeightUnstarted.block_name}) ainda sem cobertura inicial.`,
      ctaLabel: "Abrir Edital Verticalizado",
      ctaRoute: "/edital",
    };
  }

  return {
    title: "Consolidar domínio com revisão ativa e questões",
    category: "execucao",
    priority: "media",
    justification:
      "Todos os itens do edital de referência já foram iniciados. Foque em elevar tópicos de 'Estudado' para 'Dominado' com prática mensurada.",
    ctaLabel: "Revisar Edital",
    ctaRoute: "/edital",
  };
}

export function calculatePedagogyMetrics(
  data: {
    attempts: Array<{ is_correct: boolean; duration_seconds: number }>;
    errors: Array<{ resolved: boolean; occurrences: number }>;
    cards: Array<{ due_at: string }>;
    reviews: Array<{ rating: number }>;
  },
  now = new Date(),
) {
  const correct = data.attempts.filter((a) => a.is_correct).length;
  return {
    answered: data.attempts.length,
    correct,
    accuracy: data.attempts.length ? Math.round((correct / data.attempts.length) * 100) : null,
    seconds: data.attempts.reduce((sum, a) => sum + a.duration_seconds, 0),
    openErrors: data.errors.filter((e) => !e.resolved).length,
    recurringErrors: data.errors.filter((e) => e.occurrences > 1 && !e.resolved).length,
    dueCards: data.cards.filter((c) => new Date(c.due_at) <= now).length,
    reviewed: data.reviews.length,
    recall: data.reviews.length
      ? Math.round((data.reviews.filter((r) => r.rating >= 3).length / data.reviews.length) * 100)
      : null,
  };
}

export function generateInitialStrategy(input: OnboardingStrategyInput): GeneratedInitialStrategy {
  const safeWeeklyHours = Math.max(4, Math.min(60, Number(input.weeklyHoursGoal) || 20));
  const daysCount = Math.max(1, Math.min(7, input.availableDays.length || 5));
  const dailyAverageHours = Math.round((safeWeeklyHours / daysCount) * 10) / 10;

  const split =
    input.experienceLevel === "iniciante"
      ? { theoryPct: 55, questionsPct: 30, revisionPct: 15 }
      : input.experienceLevel === "intermediario"
        ? { theoryPct: 35, questionsPct: 45, revisionPct: 20 }
        : { theoryPct: 20, questionsPct: 55, revisionPct: 25 };

  // Compute weighted allocations for top 8 subjects (never overloading)
  const scored = PRF_SUBJECTS.map((subj) => {
    let weight = subj.baseWeight;
    if (input.weakSubjects.includes(subj.name)) weight *= 1.45;
    if (input.strongSubjects.includes(subj.name)) weight *= 0.72;
    if (input.preparationPhase === "pos_edital" && subj.block === "Bloco II") weight *= 1.15;
    return { ...subj, weight };
  }).sort((a, b) => b.weight - a.weight);

  const activeCount = safeWeeklyHours < 12 ? 5 : safeWeeklyHours < 22 ? 7 : 9;
  const selected = scored.slice(0, activeCount);
  const totalWeight = selected.reduce((sum, s) => sum + s.weight, 0);

  const allocations: StrategyAllocation[] = selected.map((s) => {
    const rawHours = (s.weight / totalWeight) * safeWeeklyHours;
    const weeklyHours = Math.max(1, Math.round(rawHours * 2) / 2);
    const isWeak = input.weakSubjects.includes(s.name);
    const priority: StrategyAllocation["priority"] =
      isWeak || s.block === "Bloco II" ? "critica" : s.weight >= 1.6 ? "alta" : "media";
    const focus = isWeak
      ? "Base teórica estruturada + bateria dirigida de questões"
      : input.strongSubjects.includes(s.name)
        ? "Manutenção por questões e revisão ativa"
        : "Avanço progressivo no edital + fixação";
    return {
      subject: s.name,
      block: s.block,
      weeklyHours,
      priority,
      focus,
    };
  });

  const rationale = `Estratégia calibrada para ${safeWeeklyHours}h semanais em ${daysCount} dias (${dailyAverageHours}h/dia) no formato de ${
    input.studyMode === "ciclos" ? "Ciclos de Estudo" : "Cronograma Semanal"
  }, priorizando ${activeCount} disciplinas nucleares sem sobrecarga de grade.`;

  return {
    generatedAt: new Date().toISOString(),
    mode: input.studyMode,
    phase: input.preparationPhase,
    weeklyHours: safeWeeklyHours,
    dailyAverageHours,
    split,
    allocations,
    rationale,
  };
}
