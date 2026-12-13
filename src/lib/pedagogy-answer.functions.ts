import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { answerSchema } from "./pedagogy-schemas";

export const revealQuestionAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ question_id: z.uuid(), attempt_id: z.uuid() }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const { data: answer, error } = await context.supabase.rpc("reveal_practice_answer", {
      p_question: data.question_id,
      p_attempt: data.attempt_id,
    });
    if (error) throw new Error("O gabarito só fica disponível após uma tentativa registrada.");
    return z
      .object({ correct_index: z.number().int().min(0).max(4), explanation: z.string() })
      .parse(answer);
  });

export const submitAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => answerSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("submit_practice_response", {
      p_question: data.question_id,
      p_selected: data.selected_index,
      p_seconds: data.duration_seconds,
      ...(data.confidence === null ? {} : { p_confidence: data.confidence }),
      p_attempt: data.attempt_id,
    });
    if (error) throw new Error("Não foi possível registrar a resposta. Tente novamente.");
    return result;
  });
