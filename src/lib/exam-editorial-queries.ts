import { queryOptions } from "@tanstack/react-query";
import { loadExamEditorialOverview } from "./exam-editorial.functions";

export const examEditorialOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ["exam-editorial-overview"],
    queryFn: () => loadExamEditorialOverview(),
    staleTime: 15000,
  });
