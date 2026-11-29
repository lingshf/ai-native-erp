import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { tradeBusinessDaySchema } from "@erp/core/contracts";
import { label, type Preferences } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import { masterRequest } from "../master-data-client.ts";

/** D659: the server's business day (UTC date), which also decides quote expiry. */
function useBusinessDay() {
  return useQuery({
    queryKey: ["trade-business-day"],
    queryFn: ({ signal }) =>
      masterRequest("/api/v1/trade/business-day", tradeBusinessDaySchema, { signal }),
  });
}

type WithBusinessDayProps = {
  language: Preferences["language"];
  children: (businessDay: string) => ReactNode;
};

/** Renders a form dated by the server's business day, never by the browser's local date. */
export function WithBusinessDay({ language, children }: WithBusinessDayProps) {
  const day = useBusinessDay();
  if (day.data) return children(day.data.businessDay);
  if (day.isError)
    return (
      <MessageBar tone="danger" role="alert">
        <p>{label(language, "master.error")}</p>
      </MessageBar>
    );
  return <p role="status">{label(language, "master.loading")}</p>;
}
