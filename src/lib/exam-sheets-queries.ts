import { queryOptions } from "@tanstack/react-query";
import { loadExamSheetOverview, loadExamSheetStatus } from "./exam-sheets.functions";

export const examSheetOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ["exam-sheet-overview"],
    queryFn: () => loadExamSheetOverview(),
    staleTime: 15000,
  });

export const examSheetStatusQueryOptions = (sessionId: string) =>
  queryOptions({
    queryKey: ["exam-sheet-status", sessionId],
    queryFn: () => loadExamSheetStatus({ data: { session_id: sessionId } }),
    staleTime: 60000,
  });
