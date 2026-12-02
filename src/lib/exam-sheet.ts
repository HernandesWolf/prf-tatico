// Lógica pura da Folha de Respostas: rótulos, resumo por disciplina e formatação.
// A correção em si acontece no banco (submit_exam_answer_sheet); aqui só organizamos a exibição.
import { z } from "zod";

export const sheetItemResultSchema = z.object({
  item: z.number().int(),
  booklet: z.string(),
  answer: z.enum(["C", "E"]).nullable(),
  key: z.enum(["C", "E"]).nullable(),
  result: z.enum(["correct", "wrong", "blank", "annulled"]),
});
export type SheetItemResult = z.infer<typeof sheetItemResultSchema>;

export const sheetAttemptSchema = z.object({
  id: z.string(),
  exam_session_id: z.string(),
  booklet_codes: z.array(z.string()),
  correct_count: z.number(),
  wrong_count: z.number(),
  blank_count: z.number(),
  annulled_count: z.number(),
  net_score: z.number(),
  duration_seconds: z.number(),
  submitted_at: z.string(),
});
export type SheetAttemptSummary = z.infer<typeof sheetAttemptSchema>;

export const sheetResultSchema = sheetAttemptSchema.extend({
  item_results: z.array(sheetItemResultSchema),
});
export type SheetResult = z.infer<typeof sheetResultSchema>;

export const examSessionSchema = z.object({
  id: z.string(),
  contest_code: z.string(),
  contest_name: z.string(),
  board: z.string(),
  exam_year: z.number(),
  phase: z.string(),
  session_date: z.string().nullable(),
});
export type ExamSessionSummary = z.infer<typeof examSessionSchema>;

export const bookletStatusSchema = z.object({
  booklet_code: z.string(),
  key_status: z.string(),
  version_number: z.number(),
  reviewed_at: z.string().nullable(),
  item_count: z.number(),
  annulled_count: z.number(),
  item_numbers: z.array(z.number().int()),
});
export type BookletStatus = z.infer<typeof bookletStatusSchema>;

export const examOverviewSchema = z.object({
  sessions: z.array(examSessionSchema),
  attempts: z.array(sheetAttemptSchema),
});

export function bookletLabel(code: string) {
  if (/^COMMON/i.test(code)) return "Itens comuns";
  if (/ENGLISH/i.test(code)) return "Língua estrangeira — Inglês";
  if (/SPANISH/i.test(code)) return "Língua estrangeira — Espanhol";
  return code;
}

// Cadernos que compartilham algum item (ex.: Inglês e Espanhol) não podem ser feitos juntos.
export function conflictingBooklets(selected: string, all: BookletStatus[]) {
  const mine = new Set(all.find((b) => b.booklet_code === selected)?.item_numbers ?? []);
  return all
    .filter((b) => b.booklet_code !== selected && b.item_numbers.some((n) => mine.has(n)))
    .map((b) => b.booklet_code);
}

export function toggleBooklet(selected: string[], code: string, all: BookletStatus[]) {
  if (selected.includes(code)) return selected.filter((c) => c !== code);
  const conflicts = new Set(conflictingBooklets(code, all));
  return [...selected.filter((c) => !conflicts.has(c)), code];
}

export function sheetItems(selected: string[], all: BookletStatus[]) {
  const items: Array<{ item: number; booklet: string }> = [];
  for (const code of selected) {
    const booklet = all.find((b) => b.booklet_code === code);
    for (const item of booklet?.item_numbers ?? []) items.push({ item, booklet: code });
  }
  return items.sort((a, b) => a.item - b.item);
}

export type DisciplineRow = {
  discipline: string;
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  annulled: number;
  net: number;
};

export function summarizeByDiscipline(
  results: SheetItemResult[],
  disciplines: Array<{ discipline: string; itemNumbers: number[] }>,
): DisciplineRow[] {
  const byItem = new Map(results.map((r) => [r.item, r]));
  const rows: DisciplineRow[] = [];
  for (const d of disciplines) {
    const row: DisciplineRow = {
      discipline: d.discipline,
      total: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      annulled: 0,
      net: 0,
    };
    for (const n of d.itemNumbers) {
      const r = byItem.get(n);
      if (!r) continue;
      row.total += 1;
      row[r.result] += 1;
    }
    row.net = row.correct - row.wrong;
    if (row.total > 0) rows.push(row);
  }
  return rows;
}

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
