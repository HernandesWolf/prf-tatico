import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  answerKeyItemsInputSchema,
  answerKeyVersionItemSchema,
  answerKeyVersionSchema,
  examEditorialOverviewSchema,
} from "./exam-editorial";

export const loadExamEditorialOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_exam_editorial_overview");
    if (error)
      throw new Error("Acesso restrito ou não foi possível carregar a central de gabaritos.");
    return examEditorialOverviewSchema.parse(data);
  });

export const loadAnswerKeyVersionItems = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ version_id: z.uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const { data: items, error } = await context.supabase.rpc("get_answer_key_version_items", {
      p_version: data.version_id,
    });
    if (error) throw new Error("Não foi possível carregar os itens desta versão de gabarito.");
    return z.array(answerKeyVersionItemSchema).parse(items);
  });

const draftSchema = z.object({
  session_id: z.uuid(),
  booklet_code: z.string().min(1).max(60),
  items: answerKeyItemsInputSchema,
  notes: z.string().max(2000),
});

export const draftAnswerKeyVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => draftSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("draft_answer_key_version", {
      p_session: data.session_id,
      p_booklet: data.booklet_code,
      p_items: data.items,
      p_notes: data.notes,
    });
    if (error) throw new Error(error.message || "Não foi possível criar o rascunho do gabarito.");
    return z
      .object({
        version_id: z.uuid(),
        version_number: z.number().int(),
        key_status: z.string(),
        items: z.number().int(),
        source_url: z.string().url(),
      })
      .parse(result);
  });

export const publishAnswerKeyVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ version_id: z.uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("publish_answer_key_version", {
      p_version: data.version_id,
    });
    if (error) throw new Error(error.message || "Não foi possível publicar a versão revisada.");
    return z.object({ version_id: z.uuid(), items: z.number().int() }).parse(result);
  });
