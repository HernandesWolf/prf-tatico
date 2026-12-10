import { createFileRoute } from "@tanstack/react-router";
import { SimuladoPage } from "@/components/pedagogy/Simulado";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/simulado")({
  head: () =>
    pedagogyHead(
      "Simulado",
      "Simulado Certo/Errado cronometrado, com nota líquida e desempenho por disciplina.",
    ),
  component: SimuladoRoute,
});

function SimuladoRoute() {
  const { user } = Route.useRouteContext();
  return <SimuladoPage userId={user.id} />;
}
