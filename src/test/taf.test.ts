import { describe, expect, it } from "vitest";
import tafCsv from "../../data/open-data/escuta-policial/taf-prf.csv?raw";
import { parseCsv } from "@/lib/library-catalog";
import { TAF_TESTS, tafPoints, tafScore, type TafSex } from "@/lib/taf";

const byLabel = (label: string) => {
  const test = TAF_TESTS.find((entry) => entry.label === label);
  if (!test) throw new Error(`teste não encontrado: ${label}`);
  return test;
};

describe("taf", () => {
  it("transcreve todas as faixas pontuadas do CSV (80 linhas, 5 testes × 2 sexos)", () => {
    const rows = parseCsv(tafCsv);
    expect(rows).toHaveLength(80);
    const scored = rows.filter((row) => row["tipo"] === "pontua");
    expect(scored).toHaveLength(70);
    for (const test of TAF_TESTS) {
      for (const sex of ["masculino", "feminino"] as TafSex[]) {
        const csvPoints = scored
          .filter((row) => row["teste"] === test.label && row["sexo"] === sex)
          .map((row) => Number(row["pontos"]))
          .sort((a, b) => a - b);
        const codePoints = test.thresholds[sex].map(([, points]) => points).sort((a, b) => a - b);
        expect(codePoints).toEqual(csvPoints);
      }
    }
  });

  it("pontua nos limiares e zera abaixo do mínimo", () => {
    expect(tafPoints(byLabel("Flexão em barra fixa"), "masculino", 2)).toBe(0);
    expect(tafPoints(byLabel("Flexão em barra fixa"), "masculino", 3)).toBe(2);
    expect(tafPoints(byLabel("Flexão em barra fixa"), "masculino", 12)).toBe(5);
    expect(tafPoints(byLabel("Flexão em barra fixa"), "feminino", 9)).toBe(0);
    expect(tafPoints(byLabel("Flexão em barra fixa"), "feminino", 13)).toBe(2.5);
    expect(tafPoints(byLabel("Shuttle run (ir e vir, 9,14 m)"), "masculino", 14)).toBe(0);
    expect(tafPoints(byLabel("Shuttle run (ir e vir, 9,14 m)"), "masculino", 13.99)).toBe(2);
    expect(tafPoints(byLabel("Shuttle run (ir e vir, 9,14 m)"), "feminino", 12.5)).toBe(5);
    expect(tafPoints(byLabel("Impulsão horizontal"), "masculino", 2.0)).toBe(0);
    expect(tafPoints(byLabel("Impulsão horizontal"), "feminino", 1.91)).toBe(5);
    expect(tafPoints(byLabel("Flexão abdominal (1 minuto)"), "feminino", 27)).toBe(0);
    expect(tafPoints(byLabel("Corrida de 12 minutos"), "masculino", 2300)).toBe(0);
    expect(tafPoints(byLabel("Corrida de 12 minutos"), "masculino", 2901)).toBe(5);
  });

  it("soma o total e lista os testes zerados", () => {
    const result = tafScore("masculino", {
      barra: 9,
      shuttle: 15,
      impulsao: 2.31,
      abdominal: null,
      corrida: 2901,
    });
    expect(result.total).toBe(15);
    expect(result.maxTotal).toBe(25);
    expect(result.filled).toBe(4);
    expect(result.zeroTests).toEqual(["Shuttle run (ir e vir, 9,14 m)"]);
  });
});
