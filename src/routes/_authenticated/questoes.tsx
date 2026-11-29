import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead, pedagogyQueryOptions } from "@/lib/pedagogy-queries";
import { QuestionsStudy } from "@/components/pedagogy/QuestionsStudy";
export const Route = createFileRoute("/_authenticated/questoes")({
  head: () =>
    pedagogyHead(
      "Banco de Questões",
      "Questões próprias e autorizadas, respostas e histórico para a preparação PRF 2027+.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(pedagogyQueryOptions()),
  component: QuestionsStudy,
});
