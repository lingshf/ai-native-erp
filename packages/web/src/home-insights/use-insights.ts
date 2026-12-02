import { useQuery } from "@tanstack/react-query";
import { insightsSchema } from "@erp/core/contracts/insights";
import { masterRequest } from "../master-data-client.ts";

/** AI-05 (D839): the active company's "needs attention" list for its default month, read only. */
export function useInsights(company: string) {
  return useQuery({
    queryKey: ["insights", company],
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/insights?company=${encodeURIComponent(company)}`, insightsSchema, {
        signal,
      }),
  });
}
