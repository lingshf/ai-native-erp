import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { refetchFirstPage } from "../fx/fx-api.ts";
import type { Preferences } from "../ui/index.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { CancelDialog } from "./cancel-dialog.tsx";
import type { Money } from "./line-table.tsx";
import { type Run, fetchRunPage, keys } from "./revaluation-api.ts";
import { Outcome } from "./outcome.tsx";
import { Problem } from "./revaluation-problem.tsx";
import { RunLines } from "./run-lines.tsx";
import { RunRow, cancelId } from "./run-row.tsx";

type Props = { t: FxRevaluationText; company: string; money: Money; preferences: Preferences };

/** A closed dialog gives the focus back to that row's [Cancel] (FX-AC-19); a done one does not. */
function useCancelling() {
  const [run, setRun] = useState<Run | null>(null);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (run) last.current = run.runId;
    else if (last.current) document.getElementById(cancelId(last.current))?.focus();
  }, [run]);
  const finish = () => {
    last.current = null;
    setRun(null);
  };
  return [run, setRun, finish] as const;
}

const columns = [
  "fx.scope",
  "fx.revaluationDate",
  "fx.accountingDate",
  "fx.status",
  "fx.objectCount",
  "fx.deltaTotal",
  "fx.journals",
  "fx.actions",
] as const;

/** The runs read so far and [Load more]. */
function RunTable({
  t,
  money,
  pages,
  onLines,
  onCancel,
}: {
  t: FxRevaluationText;
  money: Money;
  pages: ReturnType<typeof useRuns>;
  onLines: (run: Run) => void;
  onCancel: (run: Run) => void;
}) {
  const runs = pages.data?.pages.flatMap((page) => page.items) ?? [];
  if (pages.isSuccess && !runs.length) return <p>{t("fx.history.none")}</p>;
  return (
    <>
      {runs.length > 0 && (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="fxr-history">
            <thead>
              <tr>
                {columns.map((key) => (
                  <th key={key} scope="col">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <RunRow
                  key={run.runId}
                  t={t}
                  money={money}
                  run={run}
                  onLines={() => onLines(run)}
                  onCancel={() => onCancel(run)}
                />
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
          {t("fx.loadMore")}
        </button>
      )}
    </>
  );
}

const useRuns = (company: string) =>
  useInfiniteQuery({
    queryKey: keys.runs(company),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchRunPage(company, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });

/** The company's runs, newest first, 100 a page; [Lines] and [Cancel] per run. */
export function HistorySection({ t, company, money, preferences }: Props) {
  const client = useQueryClient();
  const pages = useRuns(company);
  const [lines, setLines] = useState<Run | null>(null);
  const [cancelling, setCancelling, finishCancelling] = useCancelling();
  const [cancelled, setCancelled] = useState<string | null>(null);
  return (
    <section aria-labelledby="fxr-history">
      <h2 id="fxr-history">{t("fx.history")}</h2>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && (
        <Problem t={t} error={pages.error} company={company} onRetry={pages.refetch} />
      )}
      {cancelled && <Outcome text={t("fx.cancel.done", { runId: cancelled })} />}
      <RunTable t={t} money={money} pages={pages} onLines={setLines} onCancel={setCancelling} />
      {lines && (
        <RunLines
          key={lines.runId}
          t={t}
          company={company}
          money={money}
          run={lines}
          preferences={preferences}
          onClose={() => setLines(null)}
        />
      )}
      {cancelling && (
        <CancelDialog
          t={t}
          company={company}
          run={cancelling}
          onClose={() => setCancelling(null)}
          onDone={() => {
            setCancelled(cancelling.runId);
            finishCancelling();
            void refetchFirstPage(client, keys.runs(company));
          }}
        />
      )}
    </section>
  );
}
