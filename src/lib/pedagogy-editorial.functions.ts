import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { questionSchema } from "./pedagogy-schemas";
import historicalSourceRegistry from "../../data/catalog/prf-historical-sources.json";

export const createQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => questionSchema.parse(v))
  .handler(async ({ data, context }) => {
    if (data.edital_item_id) {
      const { data: item } = await context.supabase
        .from("edital_items")
        .select("subject_name,edital_references(code)")
        .eq("id", data.edital_item_id)
        .single();
      if (
        !item ||
        item.subject_name !== data.subject ||
        item.edital_references?.code !== data.edital_code
      )
        throw new Error("O tópico deve pertencer à disciplina e ao edital selecionados.");
    }
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .in("role", ["admin", "moderator"]);
    if (roleError || !roles?.length)
      throw new Error("Somente a equipe editorial pode cadastrar questões no acervo.");
    const { error } = await context.supabase
      .from("practice_questions")
      .insert({ ...data, user_id: null, created_by: context.userId, editorial_status: "draft" });
    if (error) throw new Error("Não foi possível cadastrar a questão no acervo editorial.");
    return true;
  });

export const loadEditorialQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .in("role", ["admin", "moderator"]);
    if (roleError || !roles?.length) throw new Error("Acesso restrito à equipe editorial.");
    const { data, error } = await context.supabase.rpc("list_editorial_questions");
    if (error) throw new Error("Não foi possível carregar a fila editorial.");
    return z
      .array(z.record(z.string(), z.unknown()))
      .parse(data) as unknown as Database["public"]["Tables"]["practice_questions"]["Row"][];
  });

export const transitionEditorialQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.uuid(),
        nextStatus: z.enum(["draft", "in_review", "published", "rejected", "retired"]),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .in("role", ["admin", "moderator"]);
    if (roleError || !roles?.length) throw new Error("Acesso restrito à equipe editorial.");
    const { data: question, error: loadError } = await context.supabase
      .from("practice_questions")
      .select("editorial_status")
      .eq("id", data.id)
      .is("user_id", null)
      .single();
    if (loadError || !question) throw new Error("Questão editorial não encontrada.");
    const allowed: Record<string, string[]> = {
      draft: ["in_review"],
      in_review: ["published", "rejected"],
      rejected: ["draft"],
      published: ["retired"],
    };
    if (!allowed[question.editorial_status]?.includes(data.nextStatus))
      throw new Error("Transição editorial não permitida.");
    const update =
      data.nextStatus === "published"
        ? {
            editorial_status: data.nextStatus,
            reviewed_by: context.userId,
            reviewed_at: new Date().toISOString(),
          }
        : { editorial_status: data.nextStatus };
    const { data: updated, error } = await context.supabase
      .from("practice_questions")
      .update(update)
      .eq("id", data.id)
      .eq("editorial_status", question.editorial_status)
      .select("id")
      .maybeSingle();
    if (error || !updated)
      throw new Error(
        error?.message ?? "A questão foi alterada por outra pessoa. Atualize a fila.",
      );
    return true;
  });

export const importHistoricalSources = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .in("role", ["admin", "moderator"]);
    if (roleError || !roles?.length) throw new Error("Acesso restrito à equipe editorial.");
    const p_registry =
      historicalSourceRegistry as unknown as Database["public"]["Functions"]["import_exam_source_registry"]["Args"]["p_registry"];
    const { data, error } = await context.supabase.rpc("import_exam_source_registry", {
      p_registry,
    });
    if (error)
      throw new Error(
        "Não foi possível importar as referências oficiais. Verifique se a migration 0012 foi aplicada.",
      );
    return z
      .object({
        sessions_inserted: z.number().int().nonnegative(),
        documents_inserted: z.number().int().nonnegative(),
        documents_existing: z.number().int().nonnegative(),
        files_downloaded: z.literal(0),
        files_stored: z.literal(0),
        published: z.literal(0),
      })
      .parse(data);
  });
