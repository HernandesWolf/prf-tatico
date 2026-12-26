import { useQuery } from "@tanstack/react-query";
import { profileQueryOptions, studySessionsQueryOptions } from "@/lib/queries";
import { studiedToday, subjectOfDay } from "@/lib/study-session";

/**
 * Mesmo "assunto do dia" no Início e na sessão. Se perfil ou histórico
 * falharem, segue com o padrão em vez de travar o aluno.
 */
export function useDailyStudy() {
  const profile = useQuery(profileQueryOptions());
  const history = useQuery(studySessionsQueryOptions());
  const sessions = history.data ?? [];
  const weakSubjects = profile.data?.onboarding_completed ? (profile.data.weak_subjects ?? []) : [];
  return {
    loading: profile.isLoading || history.isLoading,
    subject: subjectOfDay(sessions, weakSubjects),
    weakSubjects,
    userId: profile.data?.id ?? "anon",
    hasHistory: sessions.length > 0,
    doneToday: studiedToday(sessions),
  };
}
