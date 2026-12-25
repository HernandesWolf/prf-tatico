import { createFileRoute } from "@tanstack/react-router";
import { TafPage } from "@/components/taf/TafPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/taf")({
  head: () =>
    pedagogyHead(
      "Teste físico (TAF)",
      "Calculadora de pontos do teste de aptidão física (TAF) da PRF.",
    ),
  component: TafPage,
});
