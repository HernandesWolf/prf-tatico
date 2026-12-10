import { z } from "zod";

export const examEditorialSessionSchema = z.object({
  id: z.uuid(),
  contest_code: z.string(),
  contest_name: z.string(),
  board: z.string(),
  exam_year: z.number().int(),
  phase: z.string(),
  session_date: z.string().nullable(),
  status: z.string(),
});
export type ExamEditorialSession = z.infer<typeof examEditorialSessionSchema>;

export const examEditorialDocumentSchema = z.object({
  id: z.uuid(),
  exam_session_id: z.uuid(),
  document_kind: z.string(),
  booklet_code: z.string(),
  version_number: z.number().int(),
  title: z.string(),
  source_url: z.string().url(),
  rights_status: z.string(),
  rights_evidence: z.string(),
  publication_status: z.string(),
  reviewed_at: z.string().nullable(),
  created_at: z.string(),
});
export type ExamEditorialDocument = z.infer<typeof examEditorialDocumentSchema>;

export const answerKeyVersionSchema = z.object({
  id: z.uuid(),
  exam_session_id: z.uuid(),
  booklet_code: z.string(),
  version_number: z.number().int(),
  key_status: z.string(),
  source_document_id: z.uuid().nullable(),
  source_document_title: z.string().nullable(),
  source_url: z.string().url().nullable(),
  is_current: z.boolean(),
  reviewed_at: z.string().nullable(),
  published_at: z.string().nullable(),
  notes: z.string().nullable(),
  item_count: z.number().int(),
});
export type AnswerKeyVersion = z.infer<typeof answerKeyVersionSchema>;

export const examEditorialOverviewSchema = z.object({
  sessions: z.array(examEditorialSessionSchema),
  documents: z.array(examEditorialDocumentSchema),
  versions: z.array(answerKeyVersionSchema),
});
export type ExamEditorialOverview = z.infer<typeof examEditorialOverviewSchema>;

export const answerKeyVersionItemSchema = z.object({
  item_number: z.number().int(),
  answer_value: z.string().nullable(),
  item_status: z.string(),
  correct_index: z.number().int().nullable(),
  source_note: z.string().nullable(),
  explanation: z.string().nullable(),
});
export type AnswerKeyVersionItem = z.infer<typeof answerKeyVersionItemSchema>;

export const answerKeyItemsInputSchema = z
  .array(
    z.object({
      item: z.number().int().min(1).max(1000),
      value: z.enum(["C", "E", "X"]),
    }),
  )
  .min(1)
  .max(1000)
  .superRefine((items, ctx) => {
    const seen = new Set<number>();
    items.forEach((entry, index) => {
      if (seen.has(entry.item)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "item"],
          message: `Item ${entry.item} informado mais de uma vez.`,
        });
      }
      seen.add(entry.item);
    });
  });

export function parseAnswerKeyText(raw: string) {
  const tokens = raw
    .split(/[\n,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);
  if (!tokens.length) throw new Error("Informe pelo menos um item do gabarito.");

  const parsed = tokens.map((token) => {
    const match = /^(\d{1,4})\s*[:=]\s*([CEX])$/i.exec(token);
    if (!match) {
      throw new Error(`Formato inválido: "${token}". Use, por exemplo, 1:C ou 2:E.`);
    }
    return { item: Number(match[1]), value: match[2]!.toUpperCase() as "C" | "E" | "X" };
  });

  const result = answerKeyItemsInputSchema.parse(parsed);
  return result.sort((a, b) => a.item - b.item);
}
