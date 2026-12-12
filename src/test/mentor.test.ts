import { describe, expect, it } from "vitest";
import { aiProviderStatus, getAiProvider } from "@/lib/ai-provider";
import { buildMentorRecommendations } from "@/lib/mentor";
import { calculateReadinessMetrics, computeNextStrategicAction } from "@/lib/readiness-engine";

function baseInput() {
  const readiness = calculateReadinessMetrics({
    items: [],
    progressList: [],
    sessions: [],
    weeklyHoursGoal: 20,
    availableDaysCount: 5,
  });
  const nextAction = computeNextStrategicAction({
    onboardingCompleted: true,
    weakSubjects: [],
    items: [],
    progressList: [],
    sessionsCount: 0,
  });
  return { readiness, nextAction };
}

describe("mentor determinístico", () => {
  it("recomenda começar questões quando não há evidência", () => {
    const { readiness, nextAction } = baseInput();
    const recs = buildMentorRecommendations({
      readiness,
      nextAction,
      metrics: { answered: 0, accuracy: null, openErrors: 0, recurringErrors: 0, dueCards: 0 },
      errors: [],
    });
    expect(recs.some((entry) => entry.title.includes("Sem questões"))).toBe(true);
    expect(recs.every((entry) => entry.evidence.length > 0)).toBe(true);
  });

  it("prioriza revisões vencidas e concentração de erros com evidência numérica", () => {
    const { readiness, nextAction } = baseInput();
    const recs = buildMentorRecommendations({
      readiness,
      nextAction,
      metrics: { answered: 40, accuracy: 45, openErrors: 6, recurringErrors: 2, dueCards: 25 },
      errors: [
        { subject: "Legislação de Trânsito", resolved: false, occurrences: 4 },
        { subject: "Português", resolved: true, occurrences: 9 },
      ],
    });
    const titles = recs.map((entry) => entry.title);
    expect(titles).toContain("Revisões espaçadas vencidas");
    expect(titles).toContain("Concentração de erros em Legislação de Trânsito");
    expect(titles).toContain("Precisão abaixo de 60%");
    expect(recs[0]?.priority).toBe("critica");
  });

  it("provedor de IA fica desligado sem chave no servidor", () => {
    delete process.env["AI_PROVIDER_API_KEY"];
    expect(getAiProvider()).toBeNull();
    expect(aiProviderStatus()).toEqual({ enabled: false, providerName: null });
  });
});
