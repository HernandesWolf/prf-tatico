import { describe, expect, it } from "vitest";
import { classifySimuladoFinish, formatClock, scoreSimulado, shuffle } from "@/lib/simulado";

describe("simulado", () => {
  it("calcula a nota líquida geral e por disciplina", () => {
    const result = scoreSimulado([
      { subject: "Português", isCorrect: true },
      { subject: "Português", isCorrect: false },
      { subject: "Informática", isCorrect: false },
      { subject: "Informática", isCorrect: null },
    ]);
    expect(result.overall).toEqual({ total: 4, correct: 1, wrong: 2, blank: 1, net: -1 });
    expect(result.bySubject.map((s) => [s.subject, s.net])).toEqual([
      ["Informática", -1],
      ["Português", 0],
    ]);
  });

  it("embaralha sem perder itens nem alterar a lista original", () => {
    const original = [1, 2, 3, 4];
    const shuffled = shuffle(original, () => 0);
    expect(original).toEqual([1, 2, 3, 4]);
    expect([...shuffled].sort()).toEqual(original);
  });

  it("formata o cronômetro", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(75)).toBe("01:15");
    expect(formatClock(3661)).toBe("1:01:01");
    expect(formatClock(-5)).toBe("00:00");
  });
  it("classifica a intenção: vazio descarta, parcial exige escolha, completo registra", () => {
    expect(classifySimuladoFinish(0, 20)).toBe("vazio");
    expect(classifySimuladoFinish(1, 20)).toBe("parcial");
    expect(classifySimuladoFinish(19, 20)).toBe("parcial");
    expect(classifySimuladoFinish(20, 20)).toBe("completo");
  });
});
