import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const readJson = <T>(path: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8")) as T;

type Blueprint = {
  totalItems: number;
  languageOption: { itemRange: [number, number] };
  source: { license: string; attribution: string; dataStatus: string };
  disciplines: Array<{ discipline: string; itemCount: number; itemNumbers: number[] }>;
};

type Legislation = {
  rightsBasis: string;
  documents: Array<{
    code: string;
    sourceUrl: string;
    relatedDisciplines: string[];
    linkStatus: string;
  }>;
};

describe("blueprint da prova PRF 2021", () => {
  const blueprint = readJson<Blueprint>("data/catalog/prf-2021-exam-blueprint.json");

  it("cobre os itens 1 a 120 exatamente uma vez", () => {
    const numbers = blueprint.disciplines
      .flatMap((discipline) => discipline.itemNumbers)
      .sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: blueprint.totalItems }, (_, index) => index + 1));
  });

  it("mantém contagem coerente com os números de item", () => {
    for (const discipline of blueprint.disciplines) {
      expect(discipline.itemNumbers.length).toBe(discipline.itemCount);
    }
  });

  it("reserva os itens 1 a 8 para a língua estrangeira", () => {
    const language = blueprint.disciplines.find(
      (discipline) => discipline.discipline === "Língua Estrangeira",
    );
    expect(language?.itemNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(blueprint.languageOption.itemRange).toEqual([1, 8]);
  });

  it("carrega licença, atribuição e status de dado compilado por terceiros", () => {
    expect(blueprint.source.license).toBe("CC BY 4.0");
    expect(blueprint.source.attribution).toContain("Escuta Policial");
    expect(blueprint.source.dataStatus).toMatch(/third_party/);
  });
});

describe("catálogo de legislação", () => {
  const legislation = readJson<Legislation>("data/catalog/legislation-sources.json");
  const blueprint = readJson<Blueprint>("data/catalog/prf-2021-exam-blueprint.json");
  const knownDisciplines = new Set(
    blueprint.disciplines.map((discipline) => discipline.discipline),
  );

  it("usa apenas o portal oficial da legislação federal", () => {
    for (const document of legislation.documents) {
      expect(document.sourceUrl).toMatch(/^https:\/\/www\.planalto\.gov\.br\/ccivil_03\//);
    }
  });

  it("não repete normas", () => {
    const codes = legislation.documents.map((document) => document.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("vincula cada norma a disciplinas existentes na prova", () => {
    for (const document of legislation.documents) {
      expect(document.relatedDisciplines.length).toBeGreaterThan(0);
      for (const discipline of document.relatedDisciplines) {
        expect(knownDisciplines.has(discipline)).toBe(true);
      }
    }
  });

  it("declara o fundamento legal de armazenamento", () => {
    expect(legislation.rightsBasis).toContain("art. 8º");
  });
});
