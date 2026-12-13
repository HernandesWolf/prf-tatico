import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type {
  EditalItemRecord,
  EditalItemStatus,
  StudySessionRecord,
  UserProgressRecord,
} from "@/lib/readiness-engine";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type EditalReferenceRow = Database["public"]["Tables"]["edital_references"]["Row"];

export const queryKeys = {
  profile: ["profile"] as const,
  editalReferences: ["edital-references"] as const,
  editalItems: (editalCode: string) => ["edital-items", editalCode] as const,
  editalProgress: ["edital-progress"] as const,
  studySessions: ["study-sessions"] as const,
};

export const profileQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.profile,
    queryFn: async (): Promise<ProfileRow | null> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Fallback self-heal if profile row does not yet exist
        const { data: created, error: insertError } = await supabase
          .from("profiles")
          .insert({
            id: user.id,
            email: user.email ?? null,
            full_name:
              (user.user_metadata?.["full_name"] as string | undefined) ??
              (user.user_metadata?.["name"] as string | undefined) ??
              user.email?.split("@")[0] ??
              "Candidato",
          })
          .select("*")
          .single();
        if (insertError) throw insertError;
        return created;
      }
      return data;
    },
    staleTime: 30_000,
  });

export const editalReferencesQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.editalReferences,
    queryFn: async (): Promise<EditalReferenceRow[]> => {
      const { data, error } = await supabase
        .from("edital_references")
        .select("*")
        .order("year", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60_000,
  });

export const editalItemsQueryOptions = (editalCode = "PRF-2027-BASE") =>
  queryOptions({
    queryKey: queryKeys.editalItems(editalCode),
    queryFn: async (): Promise<EditalItemRecord[]> => {
      const { data: ref, error: refErr } = await supabase
        .from("edital_references")
        .select("id")
        .eq("code", editalCode)
        .maybeSingle();
      if (refErr) throw refErr;

      const targetEditalId = ref?.id;
      if (targetEditalId) {
        const { data: items, error } = await supabase
          .from("edital_items")
          .select(
            "id, block_name, subject_name, subject_code, topic_code, topic_title, subtopic_title, weight_priority, display_order",
          )
          .eq("edital_id", targetEditalId)
          .order("display_order", { ascending: true });
        if (error) throw error;
        if (items && items.length > 0) return items;
      }

      // Fallback to PRF-2027-BASE consolidated matrix when viewing older historical reference metadata
      const { data: baseRef } = await supabase
        .from("edital_references")
        .select("id")
        .eq("code", "PRF-2027-BASE")
        .maybeSingle();
      if (!baseRef) return [];

      const { data: fallbackItems, error: fbErr } = await supabase
        .from("edital_items")
        .select(
          "id, block_name, subject_name, subject_code, topic_code, topic_title, subtopic_title, weight_priority, display_order",
        )
        .eq("edital_id", baseRef.id)
        .order("display_order", { ascending: true });
      if (fbErr) throw fbErr;
      return fallbackItems ?? [];
    },
    staleTime: 5 * 60_000,
  });

export const editalProgressQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.editalProgress,
    queryFn: async (): Promise<UserProgressRecord[]> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("user_edital_progress")
        .select(
          "edital_item_id, status, study_minutes, questions_answered, questions_correct, revisions_count, last_studied_at, next_review_at, notes, material_reference",
        )
        .eq("user_id", user.id);
      if (error) throw error;
      return (data ?? []).map((row) => ({
        ...row,
        status: row.status as EditalItemStatus,
      }));
    },
    staleTime: 15_000,
  });

export const studySessionsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.studySessions,
    queryFn: async (): Promise<StudySessionRecord[]> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("study_sessions")
        .select(
          "id, edital_item_id, subject_name, session_type, duration_minutes, questions_answered, questions_correct, notes, studied_at",
        )
        .eq("user_id", user.id)
        .order("studied_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 15_000,
  });
