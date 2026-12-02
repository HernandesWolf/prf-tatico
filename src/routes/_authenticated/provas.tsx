import { createFileRoute } from "@tanstack/react-router";
import { AnswerSheetPage } from "@/components/exams/AnswerSheet";
import { examSheetOverviewQueryOptions } from "@/lib/exam-sheets-queries";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/provas")({
  head: () =>
    pedagogyHead(
      "Folha de Respostas",
      "Resolva provas anteriores da PRF, marque Certo/Errado e receba a correção pelo gabarito revisado.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(examSheetOverviewQueryOptions()),
  component: AnswerSheetPage,
});
