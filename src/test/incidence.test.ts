import { describe, expect, it } from "vitest";
import { aggregateTopicCounts, buildIncidenceMap } from "@/lib/incidence";

const weights = [
  { subject: "Legislação de Trânsito", block: "III", items: 30, pctOfExam: 25 },
  { subject: "Língua Portuguesa", block: "I", items: 20, pctOfExam: 16.7 },
  { subject: "Física", block: "I", items: 6, pctOfExam: 5 },
];

describe("aggregateTopicCounts", () => {
  it("conta por disciplina/tópico e normaliza tópico vazio", () => {
    const counts = aggregateTopicCounts([
      { subject: "Legislação de Trânsito", topic: "Infrações" },
      { subject: "Legislação de Trânsito", topic: "Infrações" },
      { subject: "Legislação de Trânsito", topic: "  " },
      { subject: "Língua Portuguesa", topic: null },
      { subject: "  ", topic: "Ignorado" },
    ]);
    expect(counts).toContainEqual({
      subject: "Legislação de Trânsito",
      topic: "Infrações",
      questions: 2,
    });
    expect(counts).toContainEqual({
      subject: "Legislação de Trânsito",
      topic: "Tema geral",
      questions: 1,
    });
    expect(counts).toHaveLength(3);
  });
});

describe("buildIncidenceMap", () => {
  it("ordena disciplinas pelo peso na prova e tópicos pela presença no banco", () => {
    const map = buildIncidenceMap(weights, [
      { subject: "Legislação de Trânsito", topic: "Sinalização", questions: 5 },
      { subject: "Legislação de Trânsito", topic: "Infrações", questions: 15 },
      { subject: "Língua Portuguesa", topic: "Interpretação", questions: 10 },
    ]);
    expect(map.map((entry) => entry.subject)).toEqual([
      "Legislação de Trânsito",
      "Língua Portuguesa",
      "Física",
    ]);
    const transito = map[0];
    expect(transito?.bankQuestions).toBe(20);
    expect(transito?.topics.map((topic) => topic.topic)).toEqual(["Infrações", "Sinalização"]);
    expect(transito?.topics[0]?.shareOfSubject).toBe(75);
    expect(transito?.topics[0]?.barPct).toBe(100);
    expect(transito?.topics[0]?.presenceLabel).toBe("Presença alta");
    expect(transito?.topics[1]?.barPct).toBeCloseTo(33.3, 1);
  });

  it("disciplina sem questões fica em construção, sem número inventado", () => {
    const map = buildIncidenceMap(weights, []);
    const fisica = map.find((entry) => entry.subject === "Física");
    expect(fisica?.bankQuestions).toBe(0);
    expect(fisica?.topics).toEqual([]);
    expect(fisica?.examItems).toBe(6);
  });

  it("disciplina do banco fora da tabela de pesos aparece sem peso de prova", () => {
    const map = buildIncidenceMap(weights, [
      { subject: "Geopolítica", topic: "América do Sul", questions: 4 },
    ]);
    const geo = map.find((entry) => entry.subject === "Geopolítica");
    expect(geo?.examItems).toBe(0);
    expect(geo?.bankQuestions).toBe(4);
    expect(map[map.length - 1]?.subject).toBe("Geopolítica");
  });
});
