import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("impressão / PDF", () => {
  it("CSS de impressão esconde navegação e usa papel claro", () => {
    const css = readFileSync("src/styles.css", "utf8");
    expect(css).toContain("@media print");
    expect(css).toContain(".no-print");
    expect(css).toContain("break-inside: avoid");
    expect(css).toContain("@page");
  });

  it("botão de imprimir está nas três superfícies", () => {
    for (const file of [
      "src/components/pedagogy/QuestionsStudy.tsx",
      "src/components/pedagogy/Simulado.tsx",
      "src/components/exams/AnswerSheet.tsx",
    ]) {
      expect(readFileSync(file, "utf8")).toContain("PrintButton");
    }
  });
});
