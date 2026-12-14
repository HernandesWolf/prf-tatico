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

import {
  buildFullExam,
  foreignLanguageOf,
  PRF_EXAM_BLUEPRINT,
  PRF_EXAM_TOTAL_ITEMS,
  scoreByBlock,
} from "@/lib/simulado";

describe("prova completa", () => {
  const bank = (subject: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `${subject}-${i}`, subject }));

  it("blueprint soma 120 itens em 14 disciplinas", () => {
    expect(PRF_EXAM_TOTAL_ITEMS).toBe(120);
    expect(PRF_EXAM_BLUEPRINT).toHaveLength(14);
  });

  it("monta 120 sem repetição quando há acervo completo, na ordem da prova", () => {
    const available = PRF_EXAM_BLUEPRINT.flatMap((e) =>
      bank(e.subject, e.items + 5).map((q) =>
        e.subject === "Língua Estrangeira" ? { ...q, topic: "Inglês", tags: ["Inglês"] } : q,
      ),
    );
    const { slots, missingSubjects } = buildFullExam(available, () => 0.5);
    expect(slots).toHaveLength(120);
    expect(new Set(slots.map((s) => s.question.id)).size).toBe(120);
    expect(missingSubjects).toEqual([]);
    expect(slots[0]!.subject).toBe("Língua Estrangeira — Inglês");
    expect(slots[55]!.subject).toBe("Legislação de Trânsito");
    expect(slots[119]!.subject).toBe("Direitos Humanos");
  });

  it("é honesto quando falta acervo: inclui o que existe e reporta a falta", () => {
    const available = [
      ...bank("Legislação de Trânsito", 80),
      ...bank("Língua Portuguesa", 40),
      ...bank("Direito Penal", 3),
    ];
    const { slots, coverage, missingSubjects } = buildFullExam(available, () => 0.5);
    expect(slots).toHaveLength(30 + 18 + 3);
    expect(new Set(slots.map((s) => s.question.id)).size).toBe(slots.length);
    expect(coverage.find((c) => c.subject === "Direito Penal")).toEqual({
      subject: "Direito Penal",
      block: "III",
      target: 5,
      included: 3,
    });
    expect(missingSubjects).toContain("Informática");
    expect(missingSubjects).not.toContain("Legislação de Trânsito");
  });

  it("calcula nota líquida por bloco", () => {
    const result = scoreByBlock([
      { subject: "Língua Portuguesa", isCorrect: true },
      { subject: "Legislação de Trânsito", isCorrect: false },
      { subject: "Legislação de Trânsito", isCorrect: true },
      { subject: "Direito Penal", isCorrect: null },
    ]);
    expect(result).toEqual([
      { block: "I", total: 1, correct: 1, wrong: 0, blank: 0, net: 1 },
      { block: "II", total: 2, correct: 1, wrong: 1, blank: 0, net: 0 },
      { block: "III", total: 1, correct: 0, wrong: 0, blank: 1, net: 0 },
    ]);
  });
});

describe("língua estrangeira da prova completa", () => {
  const foreign = (lang: string, n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${lang}-${i}`,
      subject: "Língua Estrangeira",
      topic: lang,
      tags: ["ia-verificada", lang],
    }));

  it("identifica a língua pelo tópico/tags e ignora item sem marcação", () => {
    expect(foreignLanguageOf({ topic: "Inglês" })).toBe("ingles");
    expect(foreignLanguageOf({ tags: ["Espanhol"] })).toBe("espanhol");
    expect(foreignLanguageOf({ topic: "Gramática" })).toBeNull();
    expect(foreignLanguageOf({})).toBeNull();
  });

  it("só entram os 8 itens da língua escolhida, sem misturar a outra", () => {
    const available = [...foreign("Inglês", 10), ...foreign("Espanhol", 10)];
    const ingles = buildFullExam(available, () => 0.5, "ingles");
    expect(ingles.slots).toHaveLength(8);
    expect(ingles.slots.every((s) => s.question.id.startsWith("Inglês-"))).toBe(true);
    expect(ingles.coverage[0]).toEqual({
      subject: "Língua Estrangeira — Inglês",
      block: "I",
      target: 8,
      included: 8,
    });
    const espanhol = buildFullExam(available, () => 0.5, "espanhol");
    expect(espanhol.slots.every((s) => s.question.id.startsWith("Espanhol-"))).toBe(true);
  });

  it("sem acervo da língua escolhida, reporta em construção sem completar com a outra", () => {
    const { slots, coverage, missingSubjects } = buildFullExam(
      foreign("Inglês", 10),
      () => 0.5,
      "espanhol",
    );
    expect(slots).toHaveLength(0);
    expect(coverage[0]).toEqual({
      subject: "Língua Estrangeira — Espanhol",
      block: "I",
      target: 8,
      included: 0,
    });
    expect(missingSubjects).toContain("Língua Estrangeira — Espanhol");
  });
});

import { swapForeignLanguage } from "@/lib/simulado";

describe("troca de língua dentro da prova", () => {
  const entry = (id: string, subject: string, selected: number | null = null) => ({
    question: { id, subject, topic: subject === "Língua Estrangeira" ? "Espanhol" : "" },
    label: subject,
    selected,
  });
  const pool = [
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `en-${i}`,
      subject: "Língua Estrangeira",
      topic: "Inglês",
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `es-${i}`,
      subject: "Língua Estrangeira",
      topic: "Espanhol",
    })),
  ];

  it("remonta só os itens de língua e preserva respostas dos demais", () => {
    const entries = [
      entry("es-0", "Língua Estrangeira", 0),
      entry("pt-1", "Língua Portuguesa", 1),
      entry("es-1", "Língua Estrangeira"),
      entry("tr-1", "Legislação de Trânsito", 0),
    ];
    const next = swapForeignLanguage(
      entries,
      pool,
      "ingles",
      (question, label) => ({ question, label, selected: null }),
      () => 0.5,
    );
    expect(next).not.toBeNull();
    expect(next![0]!.question.id.startsWith("en-")).toBe(true);
    expect(next![0]!.selected).toBeNull();
    expect(next![0]!.label).toBe("Língua Estrangeira — Inglês");
    expect(next![1]).toBe(entries[1]);
    expect(next![1]!.selected).toBe(1);
    expect(next![2]!.question.id.startsWith("en-")).toBe(true);
    expect(next![3]).toBe(entries[3]);
  });

  it("sem acervo suficiente da nova língua, não troca nem mistura", () => {
    const entries = [entry("es-0", "Língua Estrangeira"), entry("es-1", "Língua Estrangeira")];
    const next = swapForeignLanguage(
      entries,
      pool.filter((q) => q.id === "en-0"),
      "ingles",
      (question, label) => ({ question, label, selected: null }),
    );
    expect(next).toBeNull();
  });
});
