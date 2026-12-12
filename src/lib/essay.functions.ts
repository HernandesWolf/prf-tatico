import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { essayStats } from "@/lib/redacao";

const essayRowSchema = z.object({
  id: z.string().uuid(),
  theme_id: z.string(),
  theme_title: z.string(),
  body: z.string(),
  word_count: z.number().int().nonnegative(),
  duration_seconds: z.number().int().nonnegative(),
  rubric: z.record(z.string(), z.number()),
  created_at: z.string(),
});
export type EssayAttempt = z.infer<typeof essayRowSchema>;

export const loadEssays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("essay_attempts")
      .select("id,theme_id,theme_title,body,word_count,duration_seconds,rubric,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Não foi possível carregar seu histórico de redações.");
    return z.array(essayRowSchema).parse(data ?? []);
  });

const saveEssayInput = z.object({
  themeId: z.string().min(1).max(80),
  themeTitle: z.string().min(1).max(300),
  body: z.string().min(1).max(20000),
  durationSeconds: z.number().int().min(0).max(86400),
  rubric: z.record(z.string(), z.number().min(0).max(5)),
});

export const saveEssay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => saveEssayInput.parse(value))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("essay_attempts")
      .insert({
        user_id: context.userId,
        theme_id: data.themeId,
        theme_title: data.themeTitle,
        body: data.body,
        word_count: essayStats(data.body).words,
        duration_seconds: data.durationSeconds,
        rubric: data.rubric,
      })
      .select("id,theme_id,theme_title,body,word_count,duration_seconds,rubric,created_at")
      .single();
    if (error) throw new Error("Não foi possível salvar a redação.");
    return essayRowSchema.parse(row);
  });

export const deleteEssay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ id: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("essay_attempts").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir a redação.");
    return { deleted: true };
  });
