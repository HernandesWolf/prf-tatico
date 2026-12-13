import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { ErrorsStudy } from "@/components/pedagogy/ErrorsStudy";
export const Route = createFileRoute("/_authenticated/erros")({
  head: () =>
    pedagogyHead(
      "Caderno de Erros",
      "Análise de causa-raiz e transformação de erros em acertos nos estudos para a PRF.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: ErrorsStudy,
});
