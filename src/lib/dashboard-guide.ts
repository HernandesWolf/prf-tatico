/**
 * Guia do dashboard de evolução para quem está começando.
 *
 * Lógica pura (sem UI) que classifica o estágio do usuário a partir dos
 * dados que já existem e monta o checklist de primeiros passos. O objetivo
 * é que um usuário novo nunca encare gráficos zerados sem saber o que cada
 * número significa nem qual é o próximo passo concreto.
 */

export type DashboardStage = "novo" | "comecando" | "ativo";

export interface DashboardStageInput {
  onboardingCompleted: boolean;
  sessionsCount: number;
  totalQuestions: number;
  coveredItems: number;
  subjectsTouched: number;
  totalSubjects: number;
}

/**
 * - "novo": nenhum dado de desempenho ainda (sem sessões, sem questões,
 *   sem tópicos cobertos). Mostra só o painel guiado.
 * - "comecando": já tem algum dado, mas pouco. Mostra checklist compacto
 *   acima do dashboard normal.
 * - "ativo": uso consistente; dashboard completo sem checklist.
 */
export function classifyDashboardStage(input: DashboardStageInput): DashboardStage {
  const hasAnyData = input.sessionsCount > 0 || input.totalQuestions > 0 || input.coveredItems > 0;
  if (!hasAnyData) return "novo";
  const isActive =
    input.sessionsCount >= 5 || input.totalQuestions >= 50 || input.coveredItems >= 10;
  return isActive ? "ativo" : "comecando";
}

export interface GettingStartedStep {
  id: string;
  title: string;
  description: string;
  done: boolean;
  ctaLabel: string;
  ctaRoute: "/onboarding" | "/questoes" | "/edital" | "/simulado" | "/revisoes";
}

export function buildGettingStartedChecklist(input: DashboardStageInput): GettingStartedStep[] {
  return [
    {
      id: "onboarding",
      title: "Conte como você estuda",
      description:
        "Informe suas horas disponíveis e disciplinas difíceis para a plataforma montar seu plano inicial.",
      done: input.onboardingCompleted,
      ctaLabel: "Fazer diagnóstico",
      ctaRoute: "/onboarding",
    },
    {
      id: "primeiras-questoes",
      title: "Responda suas primeiras questões",
      description:
        "Um treino curto já mostra seu nível real no estilo CEBRASPE (certo/errado) e alimenta sua taxa de acertos.",
      done: input.totalQuestions > 0,
      ctaLabel: "Treinar questões",
      ctaRoute: "/questoes",
    },
    {
      id: "primeira-sessao",
      title: "Registre uma sessão de estudo",
      description:
        "Anote o que estudou e por quanto tempo. É esse registro que faz suas horas e sua constância aparecerem aqui.",
      done: input.sessionsCount > 0,
      ctaLabel: "Ver o edital",
      ctaRoute: "/edital",
    },
    {
      id: "disciplinas",
      title: "Toque em pelo menos 3 disciplinas",
      description:
        input.totalSubjects > 0
          ? `Você já passou por ${input.subjectsTouched} de ${input.totalSubjects} disciplinas do edital. A prova cobra todas — espalhar o estudo evita buracos.`
          : "A prova cobra todas as disciplinas do edital — espalhar o estudo evita buracos.",
      done: input.subjectsTouched >= 3,
      ctaLabel: "Explorar disciplinas",
      ctaRoute: "/edital",
    },
    {
      id: "simulado-curto",
      title: "Faça um simulado curto",
      description:
        "Quando já tiver respondido algumas questões, um simulado curto mostra como você rende com tempo e pressão, igual ao dia da prova.",
      done: input.totalQuestions >= 30,
      ctaLabel: "Montar simulado",
      ctaRoute: "/simulado",
    },
  ];
}

export function checklistProgress(steps: GettingStartedStep[]): {
  done: number;
  total: number;
  pct: number;
} {
  const done = steps.filter((s) => s.done).length;
  const total = steps.length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Explicações em linguagem simples de cada indicador da evolução. */
export const METRIC_EXPLANATIONS = {
  prontidao: {
    title: "Indicador de Prontidão",
    text: "Um resumo de 0 a 100 da sua preparação, juntando cobertura do edital, domínio, acertos, horas e constância. Começa em 0 para todo mundo e sobe conforme você estuda — não é nota de prova nem previsão de aprovação.",
  },
  horas: {
    title: "Horas de estudo (7 dias)",
    text: "Quanto você estudou na última semana, comparado à sua meta semanal. Constância semanal vale mais que um único dia maratona.",
  },
  cobertura: {
    title: "Cobertura do edital",
    text: "Porcentagem dos tópicos do edital que você já estudou pelo menos uma vez. Cobrir tudo evita ser surpreendido por assunto nunca visto.",
  },
  dominio: {
    title: "Domínio",
    text: "Porcentagem dos tópicos que você já domina de verdade (revisou e acerta questões). É diferente de cobertura: ver o assunto uma vez não é dominar.",
  },
  acertos: {
    title: "Taxa de acertos",
    text: "Porcentagem de questões que você acertou. Na CEBRASPE, uma errada anula uma certa — por isso acertar com segurança vale mais que chutar muito.",
  },
  consistencia: {
    title: "Constância",
    text: "Quantos dias da última semana você estudou. Estudar um pouco quase todo dia fixa muito mais que estudar muito de vez em quando.",
  },
  vulneraveis: {
    title: "Pontos vulneráveis",
    text: "Tópicos que você marcou ou que seu desempenho mostrou fracos. São os primeiros candidatos a revisão, porque é neles que a banca mais tira ponto de você.",
  },
  revisoes: {
    title: "Revisões vencidas",
    text: "Revisões programadas cuja data já passou. Revisar no prazo é o que impede você de esquecer o que já estudou.",
  },
} as const;

export type MetricExplanationKey = keyof typeof METRIC_EXPLANATIONS;
