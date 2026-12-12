import { describe, expect, it } from "vitest";
import { getBancaInsights, getSubjectWeights } from "@/lib/library-catalog";

describe("inteligência de banca", () => {
  it("soma os 120 itens e 14 disciplinas do arquivo-fonte", () => {
    const insights = getBancaInsights();
    expect(insights.totalItems).toBe(120);
    expect(insights.disciplines).toBe(14);
    expect(insights.byBlock.map((entry) => entry.items)).toEqual([55, 30, 35]);
    expect(insights.weights[0]).toMatchObject({ subject: "Legislação de Trânsito", items: 30 });
    expect(insights.topThreeItems).toBe(56);
  });

  it("não inventa anuladas nem margem de corte", () => {
    const insights = getBancaInsights();
    expect(insights.annulledEnglish).toBe(10);
    expect(insights.annulledSpanish).toBe(10);
    expect(insights.neededCorrect[0]).toEqual({
      list: "Ampla concorrência",
      cutoff: 73,
      correctNeeded: 97,
      errorsTolerated: 23,
    });
    expect(getSubjectWeights().every((entry) => entry.items > 0)).toBe(true);
  });
});
