import { useQuery } from "@tanstack/react-query";
import { insightsSchema } from "@erp/core/contracts/insights";
import { masterRequest } from "../master-data-client.ts";

/**
 * AI-05 (D839): the active company's "needs attention" list for its default month, read only.
 * Re-read on every Home entry (review 6156130184): other pages change what needs attention and the
 * app-wide `staleTime: Infinity` would otherwise keep the first answer.
 */
export function useInsights(company: string) {
  return useQuery({
    queryKey: ["insights", company],
    meta: { company },
    refetchOnMount: "always",
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/insights?company=${encodeURIComponent(company)}`, insightsSchema, {
        signal,
      }),
  });
}
