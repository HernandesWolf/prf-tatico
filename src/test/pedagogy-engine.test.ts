import { describe, it, expect } from "vitest";
import { scheduleReview, reviewQueue } from "@/lib/review-engine";
import { calculatePedagogyMetrics, calculateReadinessMetrics } from "@/lib/readiness-engine";
import { questionSchema, reviewSettingsSchema, answerSchema } from "@/lib/pedagogy-schemas";
const now = new Date("2026-11-28T12:00:00Z");
const question = {
  prompt: "Pergunta própria",
  options: ["Certo", "Errado"],
  correct_index: 0,
  explanation: "Fundamentação",
  subject: "Física",
  topic: "Cinemática",
  question_type: "certo_errado",
  difficulty: "media",
  board: "Autoral",
  exam_year: null,
  source: "Material próprio",
  source_url: null,
  rights: "propria",
  rights_evidence: "Autoria própria",
  license_name: null,
  edital_code: "PRF-2027-BASE",
  edital_item_id: null,
  tags: [],
};
describe("core pedagógico", () => {
  it("aceita certo/errado e rejeita gabarito fora das alternativas", () => {
    expect(questionSchema.safeParse(question).success).toBe(true);
    expect(questionSchema.safeParse({ ...question, correct_index: 2 }).success).toBe(false);
  });
  it("exige fonte e impede certo/errado com opções diferentes", () => {
    expect(questionSchema.safeParse({ ...question, source: "" }).success).toBe(false);
    expect(questionSchema.safeParse({ ...question, options: ["A", "B"] }).success).toBe(false);
  });
  it("permite confiança opcional e rejeita resposta inválida", () => {
    const a = {
      question_id: "11111111-1111-4111-8111-111111111111",
      selected_index: 0,
      duration_seconds: 12,
      confidence: null,
      attempt_id: "22222222-2222-4222-8222-222222222222",
    };
    expect(answerSchema.safeParse(a).success).toBe(true);
    expect(answerSchema.safeParse({ ...a, selected_index: -1 }).success).toBe(false);
  });
  it("calcula apenas tentativas reais e separa reincidência resolvida", () => {
    const m = calculatePedagogyMetrics(
      {
        attempts: [
          { is_correct: true, duration_seconds: 30 },
          { is_correct: false, duration_seconds: 60 },
        ],
        errors: [
          { resolved: false, occurrences: 2 },
          { resolved: true, occurrences: 3 },
        ],
        cards: [{ due_at: "2026-11-27T00:00:00Z" }, { due_at: "2026-12-01T00:00:00Z" }],
        reviews: [{ rating: 1 }, { rating: 3 }],
      },
      now,
    );
    expect(m.answered).toBe(2);
    expect(m.accuracy).toBe(50);
    expect(m.openErrors).toBe(1);
    expect(m.recurringErrors).toBe(1);
    expect(m.dueCards).toBe(1);
    expect(m.recall).toBe(50);
  });
  it("não inventa taxa de acerto sem tentativas", () => {
    expect(
      calculatePedagogyMetrics({ attempts: [], errors: [], cards: [], reviews: [] }, now).accuracy,
    ).toBeNull();
  });
  it("prioriza cartões vencidos e limita a sessão sem incluir futuros", () => {
    expect(
      reviewQueue(
        [
          { id: "b", due_at: "2026-11-28T10:00:00Z" },
          { id: "a", due_at: "2026-11-25T10:00:00Z" },
          { id: "c", due_at: "2026-12-28T10:00:00Z" },
        ],
        now,
        1,
      ).map((c) => c.id),
    ).toEqual(["a"]);
  });
  it("agenda esquecimento antes da recordação e persiste o estado FSRS", () => {
    const again = scheduleReview(null, 1, now);
    const easy = scheduleReview(null, 4, now);
    expect(new Date(again.due_at).getTime()).toBeGreaterThan(now.getTime());
    expect(new Date(easy.due_at).getTime()).toBeGreaterThan(new Date(again.due_at).getTime());
    const second = scheduleReview(easy.fsrs_card, 3, new Date(easy.due_at));
    expect(second.fsrs_card["reps"]).toBe(2);
  });
  it("respeita o intervalo máximo configurado", () => {
    const next = scheduleReview(null, 4, now, 0.9, 7);
    expect(new Date(next.due_at).getTime() - now.getTime()).toBeLessThanOrEqual(7 * 86400000);
  });
  it("valida limites configuráveis de revisão", () => {
    expect(
      reviewSettingsSchema.safeParse({
        review_retention: 0.9,
        review_daily_limit: 20,
        review_max_interval: 365,
      }).success,
    ).toBe(true);
    expect(
      reviewSettingsSchema.safeParse({
        review_retention: 1,
        review_daily_limit: 0,
        review_max_interval: 0,
      }).success,
    ).toBe(false);
  });
  it("não duplica questões entre sessões e progresso nem infere domínio por acerto", () => {
    const m = calculateReadinessMetrics({
      items: [],
      progressList: [
        {
          edital_item_id: "a",
          status: "nao_iniciado",
          study_minutes: 0,
          questions_answered: 2,
          questions_correct: 1,
          revisions_count: 0,
          last_studied_at: null,
          next_review_at: null,
          notes: null,
          material_reference: null,
        },
      ],
      sessions: [
        {
          id: "s",
          edital_item_id: "a",
          subject_name: "Física",
          session_type: "questoes",
          duration_minutes: 1,
          questions_answered: 2,
          questions_correct: 1,
          notes: null,
          studied_at: now.toISOString(),
        },
      ],
      weeklyHoursGoal: 20,
      availableDaysCount: 5,
      now,
    });
    expect(m.totalQuestions).toBe(2);
    expect(m.masteryPct).toBe(0);
  });
});
