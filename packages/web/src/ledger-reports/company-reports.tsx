import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useSearchParams } from "react-router-dom";
import { periodsPageSchema, type CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { masterRequest, type MasterDataFailure } from "../master-data-client.ts";
import { ErrorBox } from "./error-box.tsx";
import { InvalidReportAlert, ReportFilterBar } from "./report-filter-bar.tsx";
import { isValidReportParams, reportSearch } from "./report-params.ts";
import { ReportContent } from "./report-content.tsx";
import { ledgerT } from "./types.ts";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { InterpretTarget } from "../ai-interpret/use-interpret.ts";
import {
  ledgerInterpretTarget,
  ledgerInterpretWords,
  type LedgerUrl,
  type RenderedLedger,
} from "./ledger-interpret.ts";

/** AI-04 (D852): the report's stage, already validated by `isValidReportParams`. */
const statementsScope = (stage: string) => ({
  kind: "statements" as const,
  stage: stage as "unadjusted" | "adjusted" | "postClosing",
});

function useLedgerPeriods(company: CompanyDto, params: URLSearchParams) {
  const periods = useInfiniteQuery({
    queryKey: ["ledger-periods", company.code],
    staleTime: 0,
    refetchOnMount: "always",
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/periods?company=${encodeURIComponent(company.code)}&limit=100${pageParam ? `&cursor=${pageParam}` : ""}`,
        periodsPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const months = periods.data?.pages.flatMap((page) => page.items) ?? [];
  const month = params.get("month") ?? months.at(-1)?.month;
  const requestedMonth = params.get("month");
  const previousMonth = useRef(requestedMonth);
  useEffect(() => {
    const changed = previousMonth.current !== requestedMonth;
    previousMonth.current = requestedMonth;
    if (changed && requestedMonth && !months.some((item) => item.month === requestedMonth))
      void periods.refetch();
  }, [requestedMonth, months, periods.refetch]);
  return { periods, months, month };
}

/** The ledger interprets the snapshot on screen (D1088); the statements interpret the live report. */
function reportTarget(
  ledger: boolean,
  rendered: RenderedLedger | null,
  valid: boolean,
  url: LedgerUrl,
): InterpretTarget | null {
  if (ledger) return ledgerInterpretTarget(valid ? rendered : null, url);
  // D852 ①: a pinned (watermarked) report may show older figures than the current balances AI
  // reads, so interpretation is offered only on the live report.
  if (!valid || !url.month || url.params.has("watermark")) return null;
  return { company: url.company, month: url.month, scope: statementsScope(url.stage) };
}

/** Back to the live report: drop the conflict, the cached pages and the pinned snapshot. */
function useLiveRefresh(company: CompanyDto, setConflict: (error: null) => void) {
  const [params, setParams] = useSearchParams(),
    client = useQueryClient();
  return () => {
    setConflict(null);
    void client.resetQueries({ queryKey: ["ledger-live", company.code] });
    void client.invalidateQueries({ queryKey: ["ledger-periods", company.code] });
    const next = new URLSearchParams(params);
    next.delete("watermark");
    next.delete("accountRevision");
    setParams(next);
  };
}

function ReportInterpret({
  target,
  ledger,
  preferences,
}: {
  target: InterpretTarget;
  ledger: boolean;
  preferences: Preferences;
}) {
  return (
    <InterpretButton
      key={JSON.stringify(target)}
      target={target}
      teaching={preferences.teaching}
      language={preferences.language}
      label={ledger ? ledgerInterpretWords[preferences.language] : undefined}
    />
  );
}

export function CompanyReports({
  company,
  preferences,
  conflict,
  setConflict,
}: {
  company: CompanyDto;
  preferences: Preferences;
  conflict: MasterDataFailure | null;
  setConflict: (error: MasterDataFailure | null) => void;
}) {
  const [params, setParams] = useSearchParams(),
    location = useLocation(),
    refresh = useLiveRefresh(company, setConflict);
  const [rendered, setRendered] = useState<RenderedLedger | null>(null);
  const t = ledgerT(preferences.language);
  const { periods, months, month } = useLedgerPeriods(company, params);
  const view = params.get("view") ?? "trial",
    stage = params.get("stage") ?? "adjusted",
    account = params.get("account") ?? "1000";
  const valid = isValidReportParams({ params, months, month, view, stage, account });
  const search = reportSearch(company, month, stage, params);
  const change = (fields: Record<string, string>) =>
    setParams({
      ...Object.fromEntries(params),
      company: company.code,
      month: month ?? "",
      ...fields,
    });
  const ledger = location.pathname === "/ledger";
  const url = { company: company.code, month: month ?? "", account, stage, params };
  const target = reportTarget(ledger, rendered, valid, url);
  return (
    <>
      <ReportFilterBar
        months={months}
        month={month}
        ledger={ledger}
        conflict={conflict}
        hasMorePeriods={periods.hasNextPage}
        onLoadMorePeriods={() => void periods.fetchNextPage()}
        view={view}
        stage={stage}
        change={change}
        onRefresh={refresh}
        aiAction={
          target && <ReportInterpret target={target} ledger={ledger} preferences={preferences} />
        }
        t={t}
      />
      {periods.isError && (
        <ErrorBox error={periods.error} retry={() => void periods.refetch()} t={t} />
      )}
      {!periods.isPending && !periods.isFetching && !valid && (
        <InvalidReportAlert onReload={() => setParams({ company: company.code })} t={t} />
      )}
      {valid && month && (
        <ReportContent
          ledger={ledger}
          params={params}
          search={search}
          company={company}
          month={month}
          account={account}
          stage={stage}
          view={view}
          preferences={preferences}
          conflict={conflict}
          setConflict={setConflict}
          onAdjusted={() => change({ stage: "adjusted" })}
          onLedgerRendered={setRendered}
          t={t}
        />
      )}
    </>
  );
}
