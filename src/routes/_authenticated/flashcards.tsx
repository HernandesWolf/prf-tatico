import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { CardsStudy } from "@/components/pedagogy/CardsStudy";
export const Route = createFileRoute("/_authenticated/flashcards")({
  head: () =>
    pedagogyHead("Flashcards", "Cartões pessoais de estudo e revisão ativa para concursos da PRF."),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: CardsStudy,
});
