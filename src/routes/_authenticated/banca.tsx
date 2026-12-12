import { createFileRoute } from "@tanstack/react-router";
import { BancaPage } from "@/components/banca/BancaPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/banca")({
  head: () =>
    pedagogyHead(
      "Inteligência de Banca",
      "Peso por disciplina, nota de corte e concorrência da PRF 2021 a partir dos dados reais do acervo, com fonte e amostra explícitas.",
    ),
  component: BancaPage,
});
