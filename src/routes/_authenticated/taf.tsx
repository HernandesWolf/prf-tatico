import { createFileRoute } from "@tanstack/react-router";
import { TafPage } from "@/components/taf/TafPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/taf")({
  head: () =>
    pedagogyHead(
      "TAF",
      "Calculadora de pontuação do Teste de Aptidão Física da PRF a partir da tabela de dados abertos do acervo.",
    ),
  component: TafPage,
});
