import { describe, expect, it } from "vitest";
import {
  normalizePrompt,
  validateQuestionFiles,
} from "../../scripts/lib/question-drafts-validation.mjs";

const validQuestion = {
  prompt: "É proibido estacionar em esquinas a menos de cinco metros do alinhamento da via.",
  options: ["Certo", "Errado"],
  correct_index: 0,
  explanation: "O CTB veda estacionar a menos de cinco metros do bordo do alinhamento.",
  subject: "Legislação de Trânsito",
  topic: "Estacionamento",
  question_type: "certo_errado",
  difficulty: "media",
  board: "PRF TÁTICO — Inédita (IA verificada)",
  source: "Questão inédita gerada com IA e verificada na fonte oficial",
  origin_type: "ai_generated",
  rights: "propria",
  rights_evidence: "Conteúdo autoral da plataforma, sem cópia de terceiros.",
  edital_code: "PRF-2021",
  tags: ["ctb"],
};

describe("validação estrutural compartilhada (CI + portão de publicação)", () => {
  it("aceita lote válido", () => {
    const { errors, total } = validateQuestionFiles([
      { file: "lote.json", questions: [validQuestion] },
    ]);
    expect(errors).toEqual([]);
    expect(total).toBe(1);
  });

  it("rejeita gabarito fora do intervalo e campo obrigatório ausente", () => {
    const broken = { ...validQuestion, correct_index: 9 } as Record<string, unknown>;
    delete broken["rights_evidence"];
    const { errors } = validateQuestionFiles([{ file: "lote.json", questions: [broken] }]);
    expect(errors.some((error) => error.includes("correct_index"))).toBe(true);
    expect(errors.some((error) => error.includes("rights_evidence"))).toBe(true);
  });

  it("rejeita enunciado duplicado contra o catálogo existente", () => {
    const existingPrompts = new Map([
      [normalizePrompt(validQuestion.prompt), "lote-antigo.json[1]"],
    ]);
    const { errors } = validateQuestionFiles(
      [{ file: "lote-novo.json", questions: [validQuestion] }],
      { existingPrompts },
    );
    expect(errors.some((error) => error.includes("duplicado"))).toBe(true);
  });
});
