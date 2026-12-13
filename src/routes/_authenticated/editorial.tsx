import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { EditorialConsole } from "@/components/pedagogy/EditorialConsole";
import {
  editorialQuestionsQueryOptions,
  pedagogyQueryOptions,
  pedagogyHead,
} from "@/lib/pedagogy-queries";

export const Route = createFileRoute("/_authenticated/editorial")({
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
  component: EditorialConsole,
});
