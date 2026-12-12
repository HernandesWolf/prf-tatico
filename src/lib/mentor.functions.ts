import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Expõe apenas se há provedor de IA ligado no servidor. A chave nunca sai daqui.
export const loadMentorAiStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { aiProviderStatus } = await import("@/lib/ai-provider");
    return aiProviderStatus();
  });
