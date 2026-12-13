import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { ErrorsStudy, type ErrorStatusFilter } from "@/components/pedagogy/ErrorsStudy";
export const Route = createFileRoute("/_authenticated/erros")({
  validateSearch: (search: Record<string, unknown>): { situacao?: ErrorStatusFilter } =>
    search["situacao"] === "open" ||
    search["situacao"] === "all" ||
    search["situacao"] === "resolved" ||
    search["situacao"] === "recurring"
      ? { situacao: search["situacao"] }
      : {},
  head: () =>
    pedagogyHead(
      "Caderno de Erros",
      "Análise de causa-raiz e transformação de erros em acertos nos estudos para a PRF.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: function ErrosRoute() {
    const { situacao } = Route.useSearch();
    return <ErrorsStudy initialStatus={situacao ?? "open"} />;
  },
});
