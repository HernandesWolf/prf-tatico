import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { ReviewsStudy } from "@/components/pedagogy/ReviewsStudy";
export const Route = createFileRoute("/_authenticated/revisoes")({
  validateSearch: (search: Record<string, unknown>): { disciplina?: string } =>
    typeof search["disciplina"] === "string" && search["disciplina"]
      ? { disciplina: search["disciplina"] }
      : {},
  head: () => pedagogyHead("Revisar", "Revise no dia certo o que você estudou, para não esquecer."),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: function RevisoesRoute() {
    const { disciplina } = Route.useSearch();
    return <ReviewsStudy initialSubject={disciplina ?? "all"} />;
  },
});
