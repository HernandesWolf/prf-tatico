import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  documentKindLabel,
  filterLegislation,
  formatItemRanges,
  getBlueprint,
  getContestStats,
  listExamEditions,
  listLegislation,
  parseCsv,
} from "@/lib/library-catalog";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    createFileRoute: () => (options: { component: unknown }) => ({ options }),
  };
});

describe("catálogo da Biblioteca", () => {
  it("lista edições da mais recente para a mais antiga e marca as pendentes", () => {
    const editions = listExamEditions();
    const years = editions.map((edition) => edition.examYear);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(editions.find((edition) => edition.examYear === 2021)?.pending).toBe(false);
    expect(editions.find((edition) => edition.examYear === 2002)?.pending).toBe(true);
  });

  it("ordena edital antes de caderno e caderno antes de gabarito", () => {
    const kinds = listExamEditions()
      .find((edition) => edition.examYear === 2013)
      ?.documents.map((document) => document.documentKind);
    expect(kinds?.indexOf("notice")).toBeLessThan(kinds?.indexOf("question_booklet") ?? -1);
    expect(kinds?.indexOf("question_booklet")).toBeLessThan(
      kinds?.indexOf("answer_key_final") ?? -1,
    );
  });

  it("traduz documentos complementares pelo propósito", () => {
    expect(
      documentKindLabel({ documentKind: "other", purpose: "entry_exam_notice_rectification" }),
    ).toBe("Retificação");
    expect(documentKindLabel({ documentKind: "answer_key_final" })).toBe("Gabarito definitivo");
  });

  it("compacta números de item em intervalos", () => {
    expect(formatItemRanges([56, 57, 58, 60, 1])).toBe("1, 56–58, 60");
    expect(formatItemRanges([])).toBe("");
  });

  it("filtra legislação por termo sem acento e por disciplina", () => {
    const documents = listLegislation();
    expect(filterLegislation(documents, "transito", "all").map((d) => d.code)).toContain(
      "LEI_9503_1997",
    );
    const penal = filterLegislation(documents, "", "Direito Penal");
    expect(penal.length).toBeGreaterThan(0);
    expect(penal.every((d) => d.relatedDisciplines.includes("Direito Penal"))).toBe(true);
  });

  it("lê CSV com aspas e vírgulas internas", () => {
    expect(parseCsv('a,b\n"x, y","diz ""oi"""')).toEqual([{ a: "x, y", b: 'diz "oi"' }]);
  });

  it("carrega blueprint e dados do concurso", () => {
    const blueprint = getBlueprint();
    expect(blueprint.disciplines.reduce((total, d) => total + d.itemCount, 0)).toBe(120);
    const stats = getContestStats();
    expect(stats.timeline.some((row) => row.ciclo === "2021")).toBe(true);
    expect(stats.cutoffs.length).toBeGreaterThan(0);
  });
});

describe("página Biblioteca", () => {
  it("renderiza as edições e os links oficiais", async () => {
    const { Route } = await import("@/routes/_authenticated/biblioteca");
    const Page = (Route as unknown as { options: { component: ComponentType } }).options.component;
    render(<Page />);
    expect(screen.getByRole("heading", { name: "Biblioteca" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "PRF 2021" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Abrir no Cebraspe/ }).length).toBeGreaterThan(10);
  });
});
