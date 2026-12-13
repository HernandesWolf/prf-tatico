import { describe, expect, it } from "vitest";
import {
  calculateReadinessMetrics,
  computeNextStrategicAction,
  generateInitialStrategy,
  type EditalItemRecord,
  type StudySessionRecord,
  type UserProgressRecord,
} from "@/lib/readiness-engine";

const SAMPLE_ITEMS: EditalItemRecord[] = [
  {
    id: "item-1",
    block_name: "Bloco II",
    subject_name: "Legislação de Trânsito",
    subject_code: "CTB",
    topic_code: "CTB-01",
    topic_title: "Sistema Nacional de Trânsito",
    subtopic_title: null,
    weight_priority: 3,
    display_order: 1,
  },
  {
    id: "item-2",
    block_name: "Bloco I",
    subject_name: "Língua Portuguesa",
    subject_code: "LP",
    topic_code: "LP-01",
    topic_title: "Interpretação de Textos",
    subtopic_title: null,
    weight_priority: 3,
    display_order: 2,
  },
  {
    id: "item-3",
    block_name: "Bloco III",
    subject_name: "Direito Penal",
    subject_code: "DPE",
    topic_code: "DPE-01",
    topic_title: "Aplicação da Lei Penal",
    subtopic_title: null,
    weight_priority: 2,
    display_order: 3,
  },
  {
    id: "item-4",
    block_name: "Bloco I",
    subject_name: "Física",
    subject_code: "FIS",
    topic_code: "FIS-01",
    topic_title: "Cinemática",
    subtopic_title: null,
    weight_priority: 2,
    display_order: 4,
  },
];

describe("readiness-engine", () => {
  it("returns zeroed real metrics when user has no progress or sessions", () => {
    const result = calculateReadinessMetrics({
      items: SAMPLE_ITEMS,
      progressList: [],
      sessions: [],
      weeklyHoursGoal: 20,
      availableDaysCount: 5,
      now: new Date("2026-11-28T12:00:00Z"),
    });

    expect(result.coveragePct).toBe(0);
    expect(result.masteryPct).toBe(0);
    expect(result.accuracyPct).toBeNull();
    expect(result.readinessScore).toBe(0);
  });

  it("strictly separates coverage (estudado) from mastery (dominado)", () => {
    const progress: UserProgressRecord[] = [
      {
        edital_item_id: "item-1",
        status: "estudado",
        study_minutes: 120,
        questions_answered: 20,
        questions_correct: 16,
        revisions_count: 0,
        last_studied_at: "2026-11-27T10:00:00Z",
        next_review_at: null,
        notes: null,
        material_reference: null,
      },
      {
        edital_item_id: "item-2",
        status: "dominado",
        study_minutes: 180,
        questions_answered: 30,
        questions_correct: 27,
        revisions_count: 3,
        last_studied_at: "2026-11-28T10:00:00Z",
        next_review_at: null,
        notes: null,
        material_reference: null,
      },
    ];

    const sessions: StudySessionRecord[] = [
      {
        id: "s1",
        edital_item_id: "item-1",
        subject_name: "Legislação de Trânsito",
        session_type: "questoes",
        duration_minutes: 120,
        questions_answered: 20,
        questions_correct: 16,
        notes: null,
        studied_at: "2026-11-27T10:00:00Z",
      },
      {
        id: "s2",
        edital_item_id: "item-2",
        subject_name: "Língua Portuguesa",
        session_type: "revisao",
        duration_minutes: 180,
        questions_answered: 30,
        questions_correct: 27,
        notes: null,
        studied_at: "2026-11-28T10:00:00Z",
      },
    ];

    const result = calculateReadinessMetrics({
      items: SAMPLE_ITEMS,
      progressList: progress,
      sessions,
      weeklyHoursGoal: 10,
      availableDaysCount: 5,
      now: new Date("2026-11-28T12:00:00Z"),
    });

    expect(result.coveragePct).toBe(50);
    expect(result.masteryPct).toBe(25);
    expect(result.accuracyPct).toBe(86);
    expect(result.weeklyAdherencePct).toBe(50);
    expect(result.activeDaysLast7).toBe(2);
    expect(result.readinessScore).toBeGreaterThan(0);
    expect(result.readinessScore).toBeLessThanOrEqual(100);
  });

  it("prioritizes onboarding first, then vulnerable items, then due reviews", () => {
    const onboardingAction = computeNextStrategicAction({
      onboardingCompleted: false,
      weakSubjects: ["Física"],
      items: SAMPLE_ITEMS,
      progressList: [],
      sessionsCount: 0,
    });
    expect(onboardingAction.category).toBe("onboarding");

    const vulnerableAction = computeNextStrategicAction({
      onboardingCompleted: true,
      weakSubjects: ["Física"],
      items: SAMPLE_ITEMS,
      progressList: [
        {
          edital_item_id: "item-3",
          status: "vulneravel",
          study_minutes: 60,
          questions_answered: 10,
          questions_correct: 3,
          revisions_count: 0,
          last_studied_at: "2026-11-26T10:00:00Z",
          next_review_at: null,
          notes: null,
          material_reference: null,
        },
      ],
      sessionsCount: 1,
    });
    expect(vulnerableAction.category).toBe("vulnerabilidade");
    expect(vulnerableAction.topicCode).toBe("DPE-01");
  });

  it("generates a realistic onboarding strategy without overloading subjects", () => {
    const strat = generateInitialStrategy({
      weeklyHoursGoal: 18,
      availableDays: ["seg", "ter", "qua", "qui", "sex", "sab"],
      experienceLevel: "intermediario",
      studyMode: "ciclos",
      preparationPhase: "pre_edital",
      strongSubjects: ["Língua Estrangeira"],
      weakSubjects: ["Física", "Legislação de Trânsito"],
    });

    expect(strat.dailyAverageHours).toBe(3);
    expect(strat.split.theoryPct + strat.split.questionsPct + strat.split.revisionPct).toBe(100);
    expect(strat.allocations.length).toBeLessThanOrEqual(7);
    expect(strat.allocations[0]?.subject).toBe("Legislação de Trânsito");
  });
});
