import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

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
