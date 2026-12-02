import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  bookletStatusSchema,
  examOverviewSchema,
  sheetResultSchema,
} from "./exam-sheet";

export const loadExamSheetOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_exam_sheet_overview");
    if (error) throw new Error("Não foi possível carregar as provas. Tente novamente.");
    return examOverviewSchema.parse(data);
  });

export const loadExamSheetStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ session_id: z.uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const { data: status, error } = await context.supabase.rpc("get_exam_answer_sheet_status", {
      p_session: data.session_id,
    });
    if (error) throw new Error("Não foi possível carregar os gabaritos desta prova.");
    return z.array(bookletStatusSchema).parse(status);
  });

const submitSchema = z.object({
  attempt_id: z.uuid(),
  session_id: z.uuid(),
  booklets: z.array(z.string().min(1).max(60)).min(1).max(10),
  answers: z.record(z.string().regex(/^[1-9][0-9]{0,3}$/), z.enum(["C", "E"])),
  duration_seconds: z.number().int().min(0).max(86400),
});

export const submitExamSheet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => submitSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("submit_exam_answer_sheet", {
      p_attempt: data.attempt_id,
      p_session: data.session_id,
      p_booklets: data.booklets,
      p_answers: data.answers,
      p_seconds: data.duration_seconds,
    });
    if (error) {
      // As mensagens da função são em português e seguras para exibir ao aluno.
      throw new Error(error.message || "Não foi possível corrigir a folha de respostas.");
    }
    return sheetResultSchema.parse(result);
  });
