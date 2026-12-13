import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  canViewAudience,
  countByWindow,
  distinctActiveByWindow,
  windowStart,
  type ActivitySignal,
} from "@/lib/audience";

/**
 * Painel de audiência — somente admin, verificação no servidor.
 *
 * Fontes reais (sem schema novo):
 * - Usuários cadastrados: contagem de `profiles` (+ created_at p/ novos).
 * - Usuários ativos: user_id distintos com sinal de atividade em
 *   study_sessions, question_attempts, essay_attempts ou card_reviews.
 * Visitas anônimas NÃO são medidas hoje: não há tabela de eventos/pageviews.
 * Só agregados saem daqui — nenhum dado pessoal de outros usuários.
 */
export const loadAudienceStats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError || !canViewAudience(roles?.map((entry) => entry.role) ?? [])) {
      throw new Error("Acesso restrito ao administrador da plataforma.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date();
    const since30d = windowStart(now, 30).toISOString();

    const { count: totalUsers, error: totalError } = await supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true });
    if (totalError) throw new Error("Não foi possível carregar a audiência.");

    const { data: recentProfiles, error: profilesError } = await supabaseAdmin
      .from("profiles")
      .select("created_at")
      .gte("created_at", since30d);
    if (profilesError) throw new Error("Não foi possível carregar a audiência.");

    const activityTables = [
      "study_sessions",
      "question_attempts",
      "essay_attempts",
      "card_reviews",
    ] as const;
    const signals: ActivitySignal[] = [];
    for (const table of activityTables) {
      const { data, error } = await supabaseAdmin
        .from(table)
        .select("user_id,created_at")
        .gte("created_at", since30d);
      if (error) throw new Error("Não foi possível carregar a audiência.");
      signals.push(...(data ?? []));
    }

    return {
      generatedAt: now.toISOString(),
      totalUsers: totalUsers ?? 0,
      newUsers: countByWindow(
        (recentProfiles ?? []).map((profile) => profile.created_at),
        now,
      ),
      activeUsers: distinctActiveByWindow(signals, now),
    };
  });
