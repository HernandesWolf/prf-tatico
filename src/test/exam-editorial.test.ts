import { describe, expect, it } from "vitest";
import { answerKeyItemsInputSchema, parseAnswerKeyText } from "@/lib/exam-editorial";

describe("transcrição de gabarito C/E", () => {
  it("aceita linhas, vírgulas e ponto e vírgula e ordena os itens", () => {
    expect(parseAnswerKeyText("3:X\n1:C, 2:E; 4:C")).toEqual([
      { item: 1, value: "C" },
      { item: 2, value: "E" },
      { item: 3, value: "X" },
      { item: 4, value: "C" },
    ]);
  });

  it("rejeita formato desconhecido e gabarito vazio", () => {
    expect(() => parseAnswerKeyText("1:A")).toThrow("Formato inválido");
    expect(() => parseAnswerKeyText("  ")).toThrow("Informe pelo menos um item");
  });

  it("rejeita item duplicado e número fora do intervalo", () => {
    expect(() => parseAnswerKeyText("1:C\n1:E")).toThrow();
    expect(() => answerKeyItemsInputSchema.parse([{ item: 1001, value: "C" }])).toThrow();
  });
});
