import { useQuery } from "@tanstack/react-query";
import { closeChecklistSchema } from "@erp/core/contracts/close-checklist";
import { masterRequest } from "../master-data-client.ts";

/**
 * AI-09 (D867): the month's close checklist, read only. Keyed by the preview's fingerprint too, so
 * each new close preview re-reads it and both show the same blockers.
 */
export function useCloseChecklist(company: string, month: string, fingerprint: string) {
  return useQuery({
    queryKey: ["closeChecklist", company, month, fingerprint],
    meta: { company },
    refetchOnMount: "always",
    queryFn: ({ signal }) =>
      masterRequest(
        `/api/v1/periods/close-checklist?${new URLSearchParams({ company, month })}`,
        closeChecklistSchema,
        { signal },
      ),
  });
}
