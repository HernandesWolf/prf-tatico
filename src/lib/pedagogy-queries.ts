import { queryOptions } from "@tanstack/react-query";
import { loadPedagogy } from "./pedagogy.functions";
export const pedagogyQueryOptions = () =>
  queryOptions({ queryKey: ["pedagogy"], queryFn: () => loadPedagogy(), staleTime: 15000 });
export type PedagogyData = Awaited<ReturnType<typeof loadPedagogy>>;
export function pedagogyHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — PRF TÁTICO` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — PRF TÁTICO` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
