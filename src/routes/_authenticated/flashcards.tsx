import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { CardsStudy, type CardStatusFilter } from "@/components/pedagogy/CardsStudy";
export const Route = createFileRoute("/_authenticated/flashcards")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { disciplina?: string; situacao?: CardStatusFilter } => ({
    ...(typeof search["disciplina"] === "string" && search["disciplina"]
      ? { disciplina: search["disciplina"] }
      : {}),
    ...(search["situacao"] === "all" ||
    search["situacao"] === "favorite" ||
    search["situacao"] === "due"
      ? { situacao: search["situacao"] }
      : {}),
  }),
  head: () =>
    pedagogyHead("Flashcards", "Cartões pessoais de estudo e revisão ativa para concursos da PRF."),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: function FlashcardsRoute() {
    const { disciplina, situacao } = Route.useSearch();
    return <CardsStudy initialSubject={disciplina ?? "all"} initialStatus={situacao ?? "all"} />;
  },
});
