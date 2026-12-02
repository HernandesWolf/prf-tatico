import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const loadPedagogy = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
 const db = context.supabase;
 const results = await Promise.all([db.from('practice_questions').select('id,prompt,options,subject,topic,question_type,difficulty,board,exam_year,source,rights,edital_code,edital_item_id,tags,created_at,origin_type,editorial_status,source_url').order('created_at',{ascending:false}), db.from('question_attempts').select('*').order('created_at',{ascending:false}), db.from('question_favorites').select('*'), db.from('error_notebook').select('*').order('last_error_at',{ascending:false}), db.from('review_cards').select('*').order('due_at'), db.from('card_reviews').select('*').order('created_at',{ascending:false}), db.from('edital_items').select('*'), db.from('edital_references').select('*').order('year',{ascending:false})]);
 for (const r of results) if (r.error) throw new Error('Não foi possível carregar seus estudos. Tente novamente.');
 return { questions: results[0].data ?? [], attempts: results[1].data ?? [], favorites: results[2].data ?? [], errors: results[3].data ?? [], cards: results[4].data ?? [], reviews: results[5].data ?? [], items: results[6].data ?? [], references: results[7].data ?? [] };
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

export const loadPedagogyMetrics = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc('get_pedagogy_metrics');
    if (error) throw new Error('Não foi possível carregar os indicadores pedagógicos.');
    return pedagogyMetricsSchema.parse(data);
  });
