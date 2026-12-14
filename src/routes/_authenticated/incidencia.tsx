import { createFileRoute } from "@tanstack/react-router";
import { IncidenciaPage } from "@/components/incidencia/IncidenciaPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/incidencia")({
  head: () =>
    pedagogyHead(
      "Mapa de Incidência",
      "Peso de cada disciplina na PRF 2021 e presença de cada tópico no banco publicado, com atalho direto para treinar o tópico.",
    ),
  component: IncidenciaPage,
});
