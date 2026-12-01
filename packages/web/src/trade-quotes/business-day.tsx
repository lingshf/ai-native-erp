import { type ReactNode, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tradeBusinessDaySchema } from "@erp/core/contracts/trade-quotes";
import { label, type Preferences } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import { masterRequest } from "../master-data-client.ts";

/**
 * D659: the server's business day (UTC date), which also decides quote expiry. The app caches
 * queries forever, but the day turns at UTC midnight, so every form that mounts reads it again
 * and only a value fetched since that mount counts as fresh; a cached day from before is never
 * used, even while the new one is on its way.
 */
function useFreshBusinessDay() {
  const [mountedAt] = useState(Date.now);
  const day = useQuery({
    queryKey: ["trade-business-day"],
    queryFn: ({ signal }) =>
      masterRequest("/api/v1/trade/business-day", tradeBusinessDaySchema, { signal }),
    staleTime: 0,
    refetchOnMount: "always",
    retryOnMount: true,
  });
  const fresh = day.data && day.dataUpdatedAt >= mountedAt ? day.data.businessDay : null;
  return { fresh, failed: day.isError && !day.isFetching };
}

type WithBusinessDayProps = {
  language: Preferences["language"];
  children: (businessDay: string) => ReactNode;
};

/**
 * Renders a form dated by the server's business day, never by the browser's local date. The
 * form takes the day as its initial value only, so a later read never overwrites what the user
 * typed.
 */
export function WithBusinessDay({ language, children }: WithBusinessDayProps) {
  const day = useFreshBusinessDay();
  if (day.fresh) return children(day.fresh);
  if (day.failed)
    return (
      <MessageBar tone="danger" role="alert">
        <p>{label(language, "master.error")}</p>
      </MessageBar>
    );
  return <p role="status">{label(language, "master.loading")}</p>;
}
