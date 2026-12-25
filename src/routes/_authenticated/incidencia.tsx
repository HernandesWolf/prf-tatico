import { createFileRoute } from "@tanstack/react-router";
import { IncidenciaPage } from "@/components/incidencia/IncidenciaPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/incidencia")({
  head: () =>
    pedagogyHead(
      "O que mais cai",
      "Quais matérias mais caíram na última prova da PRF, com atalho direto para treinar cada uma.",
    ),
  component: IncidenciaPage,
});
