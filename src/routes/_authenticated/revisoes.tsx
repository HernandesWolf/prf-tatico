import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { ReviewsStudy } from "@/components/pedagogy/ReviewsStudy";
export const Route = createFileRoute("/_authenticated/revisoes")({
  head: () =>
    pedagogyHead(
      "Revisão Espaçada",
      "Fila adaptativa de revisões, preferências de retenção e histórico pessoal PRF TÁTICO.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: ReviewsStudy,
});
