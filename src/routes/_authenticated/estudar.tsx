import { createFileRoute } from "@tanstack/react-router";
import { QuickSession } from "@/components/study/QuickSession";

export const Route = createFileRoute("/_authenticated/estudar")({
  head: () => ({ meta: [{ title: "Estudar agora — PRF TÁTICO" }] }),
  component: QuickSession,
});
