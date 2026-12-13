import { describe, expect, it } from "vitest";
import {
  bookletLabel,
  conflictingBooklets,
  formatDuration,
  sheetItems,
  summarizeByDiscipline,
  toggleBooklet,
  type BookletStatus,
  type SheetItemResult,
} from "@/lib/exam-sheet";

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const booklet = (code: string, items: number[]): BookletStatus => ({
  booklet_code: code,
  key_status: "final",
  version_number: 1,
  reviewed_at: "2026-01-01",
  item_count: items.length,
  annulled_count: 0,
  item_numbers: items,
});
const all = [
  booklet("COMMON_9_120", range(9, 120)),
  booklet("ENGLISH_1_8", range(1, 8)),
  booklet("SPANISH_1_8", range(1, 8)),
];

describe("folha de respostas", () => {
  it("impede combinar Inglês e Espanhol, mas permite o caderno comum com qualquer um", () => {
    expect(conflictingBooklets("ENGLISH_1_8", all)).toEqual(["SPANISH_1_8"]);
    let selected = toggleBooklet([], "COMMON_9_120", all);
    selected = toggleBooklet(selected, "ENGLISH_1_8", all);
    selected = toggleBooklet(selected, "SPANISH_1_8", all);
    expect(selected).toEqual(["COMMON_9_120", "SPANISH_1_8"]);
    expect(toggleBooklet(selected, "SPANISH_1_8", all)).toEqual(["COMMON_9_120"]);
  });

  it("monta os 120 itens em ordem original quando comum + idioma estão selecionados", () => {
    const items = sheetItems(["COMMON_9_120", "ENGLISH_1_8"], all);
    expect(items).toHaveLength(120);
    expect(items[0]).toEqual({ item: 1, booklet: "ENGLISH_1_8" });
    expect(items[119]).toEqual({ item: 120, booklet: "COMMON_9_120" });
  });

  it("resume desempenho por disciplina sem inventar itens fora da tentativa", () => {
    const results: SheetItemResult[] = [
      { item: 9, booklet: "C", answer: "C", key: "C", result: "correct" },
      { item: 10, booklet: "C", answer: "C", key: "E", result: "wrong" },
      { item: 11, booklet: "C", answer: null, key: "C", result: "blank" },
      { item: 12, booklet: "C", answer: "E", key: null, result: "annulled" },
    ];
    const rows = summarizeByDiscipline(results, [
      { discipline: "Língua Portuguesa", itemNumbers: [9, 10, 11, 12] },
      { discipline: "Física", itemNumbers: [99, 100] },
    ]);
    expect(rows).toEqual([
      {
        discipline: "Língua Portuguesa",
        total: 4,
        correct: 1,
        wrong: 1,
        blank: 1,
        annulled: 1,
        net: 0,
      },
    ]);
  });

  it("formata tempo e rótulos", () => {
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3725)).toBe("1:02:05");
    expect(bookletLabel("COMMON_9_120")).toBe("Itens comuns");
    expect(bookletLabel("SPANISH_1_8")).toBe("Língua estrangeira — Espanhol");
  });
});
