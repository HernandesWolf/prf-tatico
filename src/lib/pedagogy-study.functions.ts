import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cardSchema, errorSchema, reviewSettingsSchema } from "./pedagogy-schemas";
import { scheduleReview } from "./review-engine";

export const saveError = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ id: z.uuid().nullable(), values: errorSchema, resolved: z.boolean() }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const { error } = data.id
      ? await context.supabase
          .from("error_notebook")
          .update({ ...data.values, resolved: data.resolved })
          .eq("id", data.id)
          .eq("user_id", context.userId)
      : await context.supabase
          .from("error_notebook")
          .insert({ ...data.values, user_id: context.userId, resolved: data.resolved });
    if (error) throw new Error("Não foi possível salvar o erro.");
    return true;
  });

export const saveCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => cardSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("review_cards")
      .insert({ ...data, user_id: context.userId });
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Essa questão já possui um flashcard."
          : "Não foi possível criar o cartão.",
      );
    return true;
  });

export const reviewCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.uuid(),
        rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const { data: card, error } = await context.supabase
      .from("review_cards")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    if (error || !card) throw new Error("Cartão indisponível.");
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("review_retention,review_max_interval")
      .eq("id", context.userId)
      .single();
    const next = scheduleReview(
      card.fsrs_card,
      data.rating,
      new Date(),
      Number(profile?.review_retention ?? 0.9),
      profile?.review_max_interval ?? 365,
    );
    const { error: saveError } = await context.supabase.rpc("complete_card_review", {
      p_card: card.id,
      p_version: card.version,
      p_rating: data.rating,
      p_due: next.due_at,
      p_state: next.fsrs_card,
    });
    if (saveError) throw new Error("Cartão atualizado ou ainda não disponível. Recarregue a fila.");
    return next.due_at;
  });

export const editCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ id: z.uuid(), values: cardSchema.omit({ question_id: true }) }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("review_cards")
      .update(data.values)
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível editar o cartão.");
    return true;
  });

export const saveReviewSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => reviewSettingsSchema.parse(v))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update(data).eq("id", context.userId);
    if (error) throw new Error("Não foi possível salvar as preferências.");
    return true;
  });

export const toggleFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ id: z.uuid(), kind: z.enum(["question", "card"]), value: z.boolean() }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const { error } =
      data.kind === "card"
        ? await context.supabase
            .from("review_cards")
            .update({ favorite: data.value })
            .eq("id", data.id)
            .eq("user_id", context.userId)
        : data.value
          ? await context.supabase
              .from("question_favorites")
              .insert({ user_id: context.userId, question_id: data.id })
          : await context.supabase
              .from("question_favorites")
              .delete()
              .eq("question_id", data.id)
              .eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível atualizar o favorito.");
    return true;
  });

export const deleteStudyEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({ id: z.uuid(), kind: z.enum(["error", "card"]) }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from(data.kind === "error" ? "error_notebook" : "review_cards")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível excluir.");
    return true;
  });
