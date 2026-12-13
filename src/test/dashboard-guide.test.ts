import { describe, expect, it } from "vitest";
import {
  buildGettingStartedChecklist,
  checklistProgress,
  classifyDashboardStage,
  METRIC_EXPLANATIONS,
  type DashboardStageInput,
} from "@/lib/dashboard-guide";

const base: DashboardStageInput = {
  onboardingCompleted: false,
  sessionsCount: 0,
  totalQuestions: 0,
  coveredItems: 0,
  subjectsTouched: 0,
  totalSubjects: 14,
};

describe("classifyDashboardStage", () => {
  it("usuário sem nenhum dado é 'novo'", () => {
    expect(classifyDashboardStage(base)).toBe("novo");
    expect(classifyDashboardStage({ ...base, onboardingCompleted: true })).toBe("novo");
  });

  it("poucos dados é 'comecando'", () => {
    expect(classifyDashboardStage({ ...base, sessionsCount: 1 })).toBe("comecando");
    expect(classifyDashboardStage({ ...base, totalQuestions: 12 })).toBe("comecando");
    expect(classifyDashboardStage({ ...base, coveredItems: 3 })).toBe("comecando");
  });

  it("uso consistente é 'ativo'", () => {
    expect(classifyDashboardStage({ ...base, sessionsCount: 5 })).toBe("ativo");
    expect(classifyDashboardStage({ ...base, totalQuestions: 50 })).toBe("ativo");
    expect(classifyDashboardStage({ ...base, coveredItems: 10 })).toBe("ativo");
  });
});

describe("buildGettingStartedChecklist", () => {
  it("usuário novo: nenhum passo concluído e todos com ação concreta", () => {
    const steps = buildGettingStartedChecklist(base);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.every((s) => !s.done)).toBe(true);
    expect(steps.every((s) => s.ctaLabel.length > 0 && s.ctaRoute.startsWith("/"))).toBe(true);
    expect(checklistProgress(steps)).toEqual({ done: 0, total: steps.length, pct: 0 });
  });

  it("marca passos concluídos conforme os dados reais", () => {
    const steps = buildGettingStartedChecklist({
      ...base,
      onboardingCompleted: true,
      sessionsCount: 2,
      totalQuestions: 35,
      coveredItems: 4,
      subjectsTouched: 3,
    });
    expect(steps.every((s) => s.done)).toBe(true);
    expect(checklistProgress(steps).pct).toBe(100);
  });

  it("passo de disciplinas mostra progresso tocadas/total", () => {
    const steps = buildGettingStartedChecklist({ ...base, subjectsTouched: 1 });
    const step = steps.find((s) => s.id === "disciplinas");
    expect(step?.done).toBe(false);
    expect(step?.description).toContain("1 de 14");
  });
});

describe("METRIC_EXPLANATIONS", () => {
  it("explica todas as métricas da evolução em linguagem simples", () => {
    const keys = [
      "prontidao",
      "horas",
      "cobertura",
      "dominio",
      "acertos",
      "consistencia",
      "vulneraveis",
      "revisoes",
    ] as const;
    for (const key of keys) {
      expect(METRIC_EXPLANATIONS[key].title.length).toBeGreaterThan(0);
      expect(METRIC_EXPLANATIONS[key].text.length).toBeGreaterThan(40);
    }
  });

  it("prontidão deixa claro que começa em zero e não é nota", () => {
    expect(METRIC_EXPLANATIONS.prontidao.text).toContain("Começa em 0");
    expect(METRIC_EXPLANATIONS.prontidao.text).toContain("não é nota de prova");
  });
});
