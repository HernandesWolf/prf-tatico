import { queryOptions } from "@tanstack/react-query";
import {
  loadPedagogy,
  loadPedagogyMetrics,
  loadEditorialQuestions,
  listPracticeQuestionsPage,
  loadQuestionActivity,
} from "./pedagogy.functions";
export const pedagogyQueryOptions = () =>
  queryOptions({ queryKey: ["pedagogy"], queryFn: () => loadPedagogy(), staleTime: 15000 });
export type PedagogyData = Awaited<ReturnType<typeof loadPedagogy>>;
export function pedagogyHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — PRF TÁTICO` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — PRF TÁTICO` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://prf-tatico.vercel.app/" },
      { property: "og:image", content: "https://prf-tatico.vercel.app/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "PRF TÁTICO — Estude com método. Avance com precisão." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://prf-tatico.vercel.app/og-image.jpg" },
    ],
  };
}

export const editorialQuestionsQueryOptions = () =>
  queryOptions({
    queryKey: ["editorial-questions"],
    queryFn: () => loadEditorialQuestions(),
    staleTime: 15000,
  });

export const pedagogyMetricsQueryOptions = () =>
  queryOptions({
    queryKey: ["pedagogy-metrics"],
    queryFn: () => loadPedagogyMetrics(),
    staleTime: 15000,
  });

export const questionCatalogPageQueryOptions = (filters: {
  page: number;
  pageSize?: number | undefined;
  search?: string | undefined;
  subject?: string | undefined;
  editalCode?: string | undefined;
  status?: "all" | "new" | "wrong" | "favorite";
  difficulty?: string | undefined;
  board?: string | undefined;
  questionType?: string | undefined;
  examYear?: number | undefined;
}) =>
  queryOptions({
    queryKey: ["question-catalog-page", filters],
    queryFn: () => listPracticeQuestionsPage({ data: filters }),
    staleTime: 15000,
  });

export const questionActivityQueryOptions = (questionId: string) =>
  queryOptions({
    queryKey: ["question-activity", questionId],
    queryFn: () => loadQuestionActivity({ data: { questionId } }),
    enabled: Boolean(questionId),
    staleTime: 10000,
  });
