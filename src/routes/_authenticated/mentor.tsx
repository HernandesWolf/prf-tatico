import { createFileRoute } from "@tanstack/react-router";
import { MentorPage } from "@/components/mentor/MentorPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/mentor")({
  head: () =>
    pedagogyHead(
      "Mentor IA",
      "Recomendações explicáveis geradas dos seus dados reais de estudo: prontidão, erros, revisões e cobertura do edital.",
    ),
  component: MentorPage,
});
