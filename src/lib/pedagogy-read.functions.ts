import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const loadPedagogy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const results = await Promise.all([
      db
        .from("practice_questions")
        .select(
          "id,prompt,options,subject,topic,question_type,difficulty,board,exam_year,source,rights,edital_code,edital_item_id,tags,created_at,origin_type,editorial_status,source_url",
        )
        .order("created_at", { ascending: false }),
      db.from("question_attempts").select("*").order("created_at", { ascending: false }),
      db.from("question_favorites").select("*"),
      db.from("error_notebook").select("*").order("last_error_at", { ascending: false }),
      db.from("review_cards").select("*").order("due_at"),
      db.from("card_reviews").select("*").order("created_at", { ascending: false }),
      db.from("edital_items").select("*"),
      db.from("edital_references").select("*").order("year", { ascending: false }),
    ]);
    for (const r of results)
      if (r.error) throw new Error("Não foi possível carregar seus estudos. Tente novamente.");
    return {
      questions: results[0].data ?? [],
      attempts: results[1].data ?? [],
      favorites: results[2].data ?? [],
      errors: results[3].data ?? [],
      cards: results[4].data ?? [],
      reviews: results[5].data ?? [],
      items: results[6].data ?? [],
      references: results[7].data ?? [],
    };
  });

const pedagogyMetricsSchema = z.object({
  answered: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
  accuracy: z.number().int().min(0).max(100).nullable(),
  seconds: z.number().int().nonnegative(),
  openErrors: z.number().int().nonnegative(),
  recurringErrors: z.number().int().nonnegative(),
  dueCards: z.number().int().nonnegative(),
  reviewed: z.number().int().nonnegative(),
  recall: z.number().int().min(0).max(100).nullable(),
});

export type PedagogyMetrics = z.infer<typeof pedagogyMetricsSchema>;

export const loadPedagogyMetrics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_pedagogy_metrics");
    if (error) throw new Error("Não foi possível carregar os indicadores pedagógicos.");
    return pedagogyMetricsSchema.parse(data);
  });

const questionCatalogPageInputSchema = z.object({
  page: z.number().int().min(0).max(100000).default(0),
  pageSize: z.number().int().min(1).max(50).default(8),
  search: z.string().trim().max(160).optional(),
  subject: z.string().trim().min(1).max(120).optional(),
  editalCode: z.string().trim().min(1).max(80).optional(),
  status: z.enum(["all", "new", "wrong", "favorite"]).default("all"),
  difficulty: z.string().trim().min(1).max(40).optional(),
  board: z.string().trim().min(1).max(80).optional(),
  questionType: z.string().trim().min(1).max(60).optional(),
  examYear: z.number().int().min(1900).max(2100).optional(),
});

const questionCatalogItemSchema = z.object({
  id: z.string().uuid(),
  prompt: z.string(),
  options: z.array(z.string()),
  subject: z.string(),
  topic: z.string(),
  question_type: z.string(),
  difficulty: z.string(),
  board: z.string(),
  exam_year: z.number().int().nullable(),
  source: z.string(),
  rights: z.string(),
  edital_code: z.string(),
  edital_item_id: z.string().uuid().nullable(),
  tags: z.array(z.string()),
  created_at: z.string(),
  origin_type: z.string(),
  editorial_status: z.string(),
  source_url: z.string().nullable(),
});

const questionCatalogPageSchema = z.object({
  total: z.number().int().nonnegative(),
  items: z.array(questionCatalogItemSchema),
  page: z.number().int().nonnegative(),
  pageSize: z.number().int().positive(),
  facets: z.object({
    subjects: z.array(z.string()),
    boards: z.array(z.string()),
    years: z.array(z.number().int()),
    editalCodes: z.array(z.string()),
  }),
});

export type PracticeQuestionCatalogItem = z.infer<typeof questionCatalogItemSchema>;
export type PracticeQuestionCatalogPage = z.infer<typeof questionCatalogPageSchema>;

export const listPracticeQuestionsPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => questionCatalogPageInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    const { error: starterError } = await context.supabase.rpc("ensure_practice_question_starters");
    if (starterError) throw new Error("Não foi possível preparar o pacote inicial de questões.");

    const { data: result, error } = await context.supabase.rpc("list_practice_questions_page", {
      p_page: data.page,
      p_page_size: data.pageSize,
      ...(data.search ? { p_search: data.search } : {}),
      ...(data.subject ? { p_subject: data.subject } : {}),
      ...(data.editalCode ? { p_edital_code: data.editalCode } : {}),
      p_status: data.status,
      ...(data.difficulty ? { p_difficulty: data.difficulty } : {}),
      ...(data.board ? { p_board: data.board } : {}),
      ...(data.questionType ? { p_question_type: data.questionType } : {}),
      ...(data.examYear === undefined ? {} : { p_exam_year: data.examYear }),
    });
    if (error) throw new Error("Não foi possível carregar o catálogo de questões.");
    return questionCatalogPageSchema.parse(result);
  });

const questionActivityInputSchema = z.object({ questionId: z.uuid() });
const questionActivitySchema = z.object({
  attempts: z.array(
    z.object({
      id: z.string().uuid(),
      created_at: z.string(),
      is_correct: z.boolean(),
      duration_seconds: z.number().int().nonnegative(),
      confidence: z.number().int().min(1).max(3).nullable(),
    }),
  ),
  isFavorite: z.boolean(),
});

export const loadQuestionActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => questionActivityInputSchema.parse(value))
  .handler(async ({ data, context }) => {
    const [attemptsResult, favoriteResult] = await Promise.all([
      context.supabase
        .from("question_attempts")
        .select("id,created_at,is_correct,duration_seconds,confidence")
        .eq("question_id", data.questionId)
        .order("created_at", { ascending: false })
        .limit(10),
      context.supabase
        .from("question_favorites")
        .select("question_id")
        .eq("question_id", data.questionId)
        .maybeSingle(),
    ]);
    if (attemptsResult.error || favoriteResult.error) {
      throw new Error("Não foi possível carregar a atividade desta questão.");
    }
    return questionActivitySchema.parse({
      attempts: attemptsResult.data ?? [],
      isFavorite: Boolean(favoriteResult.data),
    });
  });
