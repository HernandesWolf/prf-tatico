import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { HISTORY_RESET_TABLES, RESET_CONFIRMATION_WORD } from "@/lib/history-reset";

/**
 * Permanently deletes the authenticated user's account and cascades all
 * associated records (profile, edital progress, study sessions).
 * Uses requireSupabaseAuth to verify the caller from the bearer token only.
 */
export const deleteOwnAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      throw new Error(`Falha ao excluir conta: ${error.message}`);
    }

    return { deleted: true };
  });

const resetHistoryInput = z.object({
  confirmation: z.literal(RESET_CONFIRMATION_WORD),
});

/**
 * Reseta todo o histórico de desempenho do próprio usuário (tentativas,
 * evolução, caderno de erros, flashcards/FSRS, sessões, redações e progresso
 * no edital), sem apagar conta, perfil, metas nem conteúdo compartilhado.
 *
 * question_attempts e card_reviews não têm DELETE liberado para o papel
 * authenticated (escrita só via RPC), por isso a exclusão roda no servidor
 * com service role — mas sempre filtrada pelo userId vindo do token de
 * autenticação, nunca por um id enviado pelo cliente.
 */
export const resetOwnHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => resetHistoryInput.parse(value))
  .handler(async ({ context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Os tipos gerados ainda não incluem exam_sheet_attempts; o cast fica
    // restrito a esta exclusão filtrada por user_id.
    const db = supabaseAdmin as unknown as {
      from: (table: string) => {
        delete: (options: { count: "exact" }) => {
          eq: (
            column: string,
            value: string,
          ) => Promise<{ error: { message: string } | null; count: number | null }>;
        };
      };
    };

    const deleted: Record<string, number> = {};
    for (const table of HISTORY_RESET_TABLES) {
      const { error, count } = await db
        .from(table)
        .delete({ count: "exact" })
        .eq("user_id", userId);
      if (error) {
        throw new Error(
          `Falha ao resetar o histórico (${table}). Parte dos dados pode já ter sido apagada; tente novamente.`,
        );
      }
      deleted[table] = count ?? 0;
    }

    return { reset: true, deleted };
  });
