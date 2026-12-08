import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { type RunSummary, costingKeys, fetchRuns } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";

type Props = { company: string; t: CostingText };
const columns = [
  "sourceType",
  "sourceRef",
  "period",
  "accountingDate",
  "journal",
  "status",
] as const;

/** Posted or reversed, in text and an icon, never colour alone (readability). */
export function RunStatus({
  run,
  t,
}: {
  run: Pick<RunSummary, "reversalJournalId">;
  t: CostingText;
}) {
  const reversed = run.reversalJournalId !== null;
  return (
    <span className={reversed ? "costing-status-reversed" : "costing-status-posted"}>
      <span aria-hidden="true">{reversed ? "↺ " : "✓ "}</span>
      {t(reversed ? "costing.status.reversed" : "costing.status.posted")}
    </span>
  );
}

export const journalLink = (company: string, id: string) =>
  `/journals?${new URLSearchParams({ company, id })}`;
export const runLink = (company: string, runId: string) =>
  `/costing-postings/${runId}?${new URLSearchParams({ company })}`;

function RunRow({ company, run, t }: Props & { run: RunSummary }) {
  return (
    <tr>
      <td>{t(`costing.sourceType.${run.sourceType}`)}</td>
      <td>
        <Link to={runLink(company, run.runId)}>{run.sourceRef}</Link>
      </td>
      <td>{run.period}</td>
      <td>{run.accountingDate}</td>
      <td>
        <Link to={journalLink(company, run.postingJournalId)}>{run.postingJournalId}</Link>
      </td>
      <td>
        <RunStatus run={run} t={t} />
      </td>
    </tr>
  );
}

/** §1: the company's runs, newest accounting date first, 50 a page, and [New posting]. */
export function RunList({ company, t }: Props) {
  const pages = useInfiniteQuery({
    queryKey: costingKeys.runs(company),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchRuns(company, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    // Posting and reversing invalidate the list while it is unmounted.
    refetchOnMount: true,
  });
  const runs = pages.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section aria-labelledby="costing-list">
      <h2 id="costing-list">{t("costing.list")}</h2>
      <Link
        className="btn btn-primary"
        to={`/costing-postings/new?${new URLSearchParams({ company })}`}
      >
        {t("costing.new")}
      </Link>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && (
        <MessageBar tone="danger" role="alert">
          <p>{t("master.error")}</p>
          <button type="button" className="btn btn-secondary" onClick={() => void pages.refetch()}>
            {t("master.retry")}
          </button>
        </MessageBar>
      )}
      {pages.isSuccess && !runs.length && <p>{t("costing.none")}</p>}
      {runs.length > 0 && (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="costing-list">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {t(`costing.column.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <RunRow key={run.runId} company={company} run={run} t={t} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          {t("costing.loadMore")}
        </button>
      )}
    </section>
  );
}
