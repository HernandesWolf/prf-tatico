import { createFileRoute } from "@tanstack/react-router";
import { pedagogyHead } from "@/lib/pedagogy-queries";
import { QuestionsStudy } from "@/components/pedagogy/QuestionsStudy";

export const Route = createFileRoute("/_authenticated/questoes")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { disciplina?: string; topico?: string; historico?: "new" | "wrong" | "favorite" } => ({
    ...(typeof search["disciplina"] === "string" && search["disciplina"]
      ? { disciplina: search["disciplina"] }
      : {}),
    ...(typeof search["topico"] === "string" && search["topico"]
      ? { topico: search["topico"] }
      : {}),
    ...(search["historico"] === "new" ||
    search["historico"] === "wrong" ||
    search["historico"] === "favorite"
      ? { historico: search["historico"] }
      : {}),
  }),
  head: () =>
    pedagogyHead(
      "Banco de Questões",
      "Questões próprias e autorizadas, respostas e histórico para a preparação PRF 2027+.",
    ),
  component: QuestionsStudy,
});
