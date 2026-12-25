// Mentor determinístico: recomendações explicáveis derivadas apenas dos dados
// reais do aluno (readiness engine, métricas pedagógicas, caderno de erros).
// Nenhuma chamada a provedor de IA acontece aqui; a camada plugável vive em
// ai-provider.ts e fica desligada sem AI_PROVIDER_API_KEY no servidor.
import type { ReadinessMetrics, StrategicAction } from "@/lib/readiness-engine";

export interface MentorMetrics {
  answered: number;
  accuracy: number | null;
  openErrors: number;
  recurringErrors: number;
  dueCards: number;
}

export interface MentorErrorEntry {
  subject: string;
  resolved: boolean;
  occurrences: number;
}

export type MentorRoute =
  | "/dashboard"
  | "/edital"
  | "/questoes"
  | "/erros"
  | "/revisoes"
  | "/simulado"
  | "/onboarding"
  | "/banca"
  | "/taf"
  | "/redacao";

export interface MentorRecommendation {
  priority: "critica" | "alta" | "media";
  title: string;
  /** Número real do aluno que sustenta a recomendação. */
  evidence: string;
  action: string;
  route: MentorRoute;
  ctaLabel: string;
}

const PRIORITY_ORDER = { critica: 0, alta: 1, media: 2 } as const;

export function buildMentorRecommendations(input: {
  readiness: ReadinessMetrics;
  metrics: MentorMetrics;
  errors: MentorErrorEntry[];
  nextAction: StrategicAction;
}): MentorRecommendation[] {
  const { readiness, metrics, errors, nextAction } = input;
  const recommendations: MentorRecommendation[] = [];

  recommendations.push({
    priority: nextAction.priority,
    title: nextAction.title,
    evidence: nextAction.justification,
    action:
      "É a próxima ação estratégica calculada pelo motor de prontidão a partir do seu edital, sessões e progresso.",
    route: nextAction.ctaRoute,
    ctaLabel: nextAction.ctaLabel,
  });

  if (metrics.dueCards > 0) {
    recommendations.push({
      priority: metrics.dueCards >= 20 ? "critica" : "alta",
      title: "Revisões espaçadas vencidas",
      evidence: `${metrics.dueCards} cartão(ões) com revisão vencida agora.`,
      action:
        "Limpe a fila de revisões antes de conteúdo novo: retenção cai rápido quando o intervalo estoura.",
      route: "/revisoes",
      ctaLabel: "Revisar agora",
    });
  }

  if (metrics.recurringErrors > 0) {
    recommendations.push({
      priority: "alta",
      title: "Erros para transformar em acerto",
      evidence: `${metrics.recurringErrors} erro(s) repetido(s) mais de uma vez e ainda não resolvido(s), de ${metrics.openErrors} aberto(s).`,
      action:
        "Abra o caderno de erros, identifique a causa-raiz de cada erro que voltou e refaça questões do tema.",
      route: "/erros",
      ctaLabel: "Abrir caderno de erros",
    });
  }

  const openBySubject = new Map<string, number>();
  for (const error of errors) {
    if (!error.resolved) {
      openBySubject.set(error.subject, (openBySubject.get(error.subject) ?? 0) + error.occurrences);
    }
  }
  const [worstSubject, worstCount = 0] =
    [...openBySubject.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (worstSubject && worstCount >= 3) {
    recommendations.push({
      priority: "alta",
      title: `Concentração de erros em ${worstSubject}`,
      evidence: `${worstCount} ocorrência(s) de erro em aberto nessa disciplina, a maior concentração atual.`,
      action:
        "Priorize teoria curta + questões dessa disciplina na próxima sessão e registre a causa de cada erro novo.",
      route: "/questoes",
      ctaLabel: "Treinar questões",
    });
  }

  if (readiness.vulnerableItems > 0) {
    recommendations.push({
      priority: "media",
      title: "Itens do edital em construção",
      evidence: `${readiness.vulnerableItems} item(ns) para fortalecer; cobertura atual de ${readiness.coveragePct}% e domínio de ${readiness.masteryPct}%.`,
      action:
        "Revisite os itens em construção no edital verticalizado e suba o nível com prática medida — cada avanço conta.",
      route: "/edital",
      ctaLabel: "Ver o que cai na prova",
    });
  }

  if (metrics.answered === 0) {
    recommendations.push({
      priority: "alta",
      title: "Sem questões respondidas ainda",
      evidence: "Nenhuma tentativa registrada: o mentor ainda não tem evidência do seu desempenho.",
      action: "Responda o pacote inicial de questões para gerar histórico, erros e revisões reais.",
      route: "/questoes",
      ctaLabel: "Começar questões",
    });
  } else if (metrics.accuracy !== null && metrics.accuracy < 60 && metrics.answered >= 20) {
    recommendations.push({
      priority: "media",
      title: "Precisão abaixo de 60%",
      evidence: `${metrics.accuracy}% de acertos em ${metrics.answered} questões respondidas. Na regra Cebraspe (+1/−1/0), chutar sem base custa ponto.`,
      action:
        "Treine em modo de estudo com explicação imediata e deixe itens sem convicção em branco no simulado.",
      route: "/simulado",
      ctaLabel: "Fazer simulado",
    });
  }

  if (readiness.weeklyAdherencePct < 50 && readiness.weeklyGoalMinutes > 0) {
    recommendations.push({
      priority: "media",
      title: "Meta semanal abaixo da metade",
      evidence: `${readiness.weeklyStudyMinutes} de ${readiness.weeklyGoalMinutes} minutos da meta semanal (${readiness.weeklyAdherencePct}%).`,
      action:
        "Registre as sessões de estudo e ajuste a estratégia se a meta estiver fora da sua rotina real.",
      route: "/onboarding",
      ctaLabel: "Ajustar meu plano",
    });
  }

  const seen = new Set<string>();
  return recommendations
    .filter((entry) => {
      if (seen.has(entry.title)) return false;
      seen.add(entry.title);
      return true;
    })
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}
