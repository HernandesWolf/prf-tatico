import { createFileRoute } from "@tanstack/react-router";
import { MentorPage } from "@/components/mentor/MentorPage";
import { pedagogyHead } from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/mentor")({
  head: () =>
    pedagogyHead(
      "Seu próximo passo",
      "A plataforma olha seu estudo e mostra o próximo passo, explicando o porquê.",
    ),
  component: MentorPage,
});
