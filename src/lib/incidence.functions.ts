import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aggregateTopicCounts } from "@/lib/incidence";

/**
 * Contagem de questões publicadas por disciplina/tópico para o Mapa de
 * Incidência. Lê só subject/topic (sem enunciado nem gabarito), paginando
 * para não truncar quando o banco passar de mil questões.
 */
export const loadTopicCounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const pageSize = 1000;
    const rows: Array<{ subject: string; topic: string | null }> = [];
    for (let page = 0; ; page += 1) {
      const { data, error } = await context.supabase
        .from("practice_questions")
        .select("subject,topic")
        .eq("editorial_status", "published")
        .order("id", { ascending: true })
        .range(page * pageSize, page * pageSize + pageSize - 1);
      if (error) throw new Error("Não foi possível carregar o mapa de incidência.");
      rows.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }
    return aggregateTopicCounts(rows);
  });
