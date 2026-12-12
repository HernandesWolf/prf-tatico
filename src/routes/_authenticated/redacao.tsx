import { createFileRoute } from "@tanstack/react-router";
import { RedacaoPage } from "@/components/redacao/RedacaoPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/redacao")({
  head: () =>
    pedagogyHead(
      "Redação",
      "Treino de prova discursiva com temas autorais, cronômetro, contagem de linhas e palavras, rubrica de autoavaliação e histórico.",
    ),
  component: RedacaoPage,
});
