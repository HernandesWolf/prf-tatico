import { describe, expect, it, vi } from "vitest";
import {
  LESSONS,
  MIXED_LESSON,
  nextSubject,
  pickQuestions,
  subjectOfDay,
} from "@/lib/study-session";

const now = new Date("2026-12-26T12:00:00");
const session = (subject_name: string, studied_at: string) => ({ subject_name, studied_at });
const q = (...ids: string[]) => ids.map((id) => ({ id }));

describe("assunto do dia", () => {
  it("conta nova começa pela matéria de maior peso", () => {
    expect(subjectOfDay([], [], now)).toBe("Legislação de Trânsito");
  });
  it("matéria difícil do plano vem primeiro", () => {
    expect(subjectOfDay([], ["Física"], now)).toBe("Física");
  });
  it("avança depois de um dia estudado e não muda no mesmo dia", () => {
    const yesterday = session("Legislação de Trânsito", "2026-12-25T12:00:00");
    expect(subjectOfDay([yesterday], [], now)).toBe("Língua Portuguesa");
    const today = session("Língua Portuguesa", "2026-12-26T09:00:00");
    expect(subjectOfDay([today, yesterday], [], now)).toBe("Língua Portuguesa");
  });
  it("entende nomes do edital e dá a volta na lista", () => {
    const last = session("Geopolítica Brasileira", "2026-12-20T12:00:00");
    expect(subjectOfDay([last], [], now)).toBe("Legislação de Trânsito");
    expect(nextSubject("Geopolítica", [])).toBe("Legislação de Trânsito");
  });
  it("mantém as explicações curtas", () => {
    for (const lesson of [...LESSONS, MIXED_LESSON]) {
      expect(lesson.text.length, lesson.subject).toBeLessThanOrEqual(140);
    }
  });
});

describe("escolha das questões", () => {
  it("completa as inéditas com as já vistas, sem repetir", async () => {
    const fetch = vi.fn(async ({ status }: { status: string }) =>
      status === "new" ? q("a", "b") : q("a", "b", "c", "d", "e"),
    );
    const result = await pickQuestions("Física", fetch);
    expect(result.questions.map((x) => x.id)).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("vira treino misturado quando o assunto não tem acervo", async () => {
    const result = await pickQuestions("Física", async ({ subject }) => (subject ? [] : q("x")));
    expect(result).toEqual({ subject: null, questions: q("x") });
  });
});
