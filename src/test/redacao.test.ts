import { describe, expect, it } from "vitest";
import { ESSAY_THEMES, essayStats, rubricTotal } from "@/lib/redacao";

describe("redação", () => {
  it("conta palavras, parágrafos e estima linhas manuscritas", () => {
    const stats = essayStats("Primeiro parágrafo com cinco palavras.\n\nSegundo parágrafo aqui.");
    expect(stats.words).toBe(8);
    expect(stats.paragraphs).toBe(2);
    expect(stats.estimatedLines).toBe(1);
    expect(essayStats("").words).toBe(0);
    expect(essayStats("a".repeat(130)).estimatedLines).toBe(2);
  });

  it("temas são de treino autorais e a rubrica limita notas a 0–5", () => {
    expect(ESSAY_THEMES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(ESSAY_THEMES.map((theme) => theme.id)).size).toBe(ESSAY_THEMES.length);
    expect(rubricTotal({ tema: 5, argumentacao: 9, estrutura: -2 })).toEqual({
      total: 10,
      max: 25,
    });
  });
});
