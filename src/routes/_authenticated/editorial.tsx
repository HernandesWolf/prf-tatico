import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  EditorialConsole,
  type EditorialStatusFilter,
} from "@/components/pedagogy/EditorialConsole";
import {
  editorialQuestionsQueryOptions,
  pedagogyQueryOptions,
  pedagogyHead,
} from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/editorial")({
  validateSearch: (search: Record<string, unknown>): { status?: EditorialStatusFilter } =>
    search["status"] === "all" ||
    search["status"] === "draft" ||
    search["status"] === "in_review" ||
    search["status"] === "published" ||
    search["status"] === "rejected"
      ? { status: search["status"] }
      : {},
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw redirect({ to: "/auth", search: { mode: "login", redirect: "/editorial" } });
    }
    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    if (error || !roles?.some((entry) => entry.role === "admin" || entry.role === "moderator")) {
      throw redirect({ to: "/dashboard" });
    }
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(pedagogyQueryOptions()),
      context.queryClient.ensureQueryData(editorialQuestionsQueryOptions()),
    ]);
  },
  head: () =>
    pedagogyHead(
      "Central Editorial",
      "Gestão de questões, proveniência, direitos e publicação do catálogo institucional.",
    ),
  component: function EditorialRoute() {
    const { status } = Route.useSearch();
    return <EditorialConsole initialStatus={status ?? "all"} />;
  },
});
