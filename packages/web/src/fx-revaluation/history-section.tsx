import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { refetchFirstPage } from "../fx/fx-api.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { CancelDialog } from "./cancel-dialog.tsx";
import type { Money } from "./line-table.tsx";
import { type Run, fetchRunPage, keys } from "./revaluation-api.ts";
import { Problem } from "./revaluation-problem.tsx";
import { RunLines } from "./run-lines.tsx";

type Props = { t: FxRevaluationText; company: string; money: Money };
const cancelId = (runId: string) => `fxr-cancel-${runId}`;

/** D821 11: cancelled, a cancel run (naming what it reverses) or in effect. */
function statusOf(t: FxRevaluationText, run: Run) {
  if (run.cancelledBy) return t("fx.status.cancelled");
  if (run.cancels) return t("fx.status.cancelRun", { runId: run.cancels });
  return t("fx.status.active");
}

/** A closed dialog gives the focus back to that row's [Cancel] (FX-AC-19). */
function useCancelling() {
  const [run, setRun] = useState<Run | null>(null);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (run) last.current = run.runId;
    else if (last.current) document.getElementById(cancelId(last.current))?.focus();
  }, [run]);
  return [run, setRun] as const;
}

function RunRow({
  t,
  run,
  onLines,
  onCancel,
}: {
  t: FxRevaluationText;
  run: Run;
  onLines: () => void;
  onCancel: () => void;
}) {
  const active = !run.cancelledBy && !run.cancels;
  return (
    <tr>
      <td>{t(`fx.scope.${run.scope}`)}</td>
      <td>{run.revaluationDate}</td>
      <td>{run.accountingDate}</td>
      <td>{statusOf(t, run)}</td>
      <td>{run.journalIds.join(", ")}</td>
      <td>
        <button type="button" className="btn btn-secondary" onClick={onLines}>
          {t("fx.lines")}
        </button>{" "}
        {active && (
          <button
            id={cancelId(run.runId)}
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
          >
            {t("fx.cancel")}
          </button>
        )}
      </td>
    </tr>
  );
}

/** The company's runs, newest first, 100 a page; [Lines] and [Cancel] per run. */
export function HistorySection({ t, company, money }: Props) {
  const client = useQueryClient();
  const pages = useInfiniteQuery({
    queryKey: keys.runs(company),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchRunPage(company, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const runs = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const [lines, setLines] = useState<string | null>(null);
  const [cancelling, setCancelling] = useCancelling();
  const [cancelled, setCancelled] = useState<string | null>(null);
  const done = useRef<HTMLParagraphElement>(null);
  // A confirmed cancel removes the row's [Cancel]; the focus goes to the outcome instead.
  useEffect(() => {
    if (cancelled) done.current?.focus();
  }, [cancelled]);
  return (
    <section aria-labelledby="fxr-history">
      <h2 id="fxr-history">{t("fx.history")}</h2>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && (
        <Problem t={t} error={pages.error} company={company} onRetry={pages.refetch} />
      )}
      {pages.isSuccess && !runs.length && <p>{t("fx.history.none")}</p>}
      {cancelled && (
        <p ref={done} role="status" tabIndex={-1}>
          {t("fx.cancel.done", { runId: cancelled })}
        </p>
      )}
      {runs.length > 0 && (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="fxr-history">
            <thead>
              <tr>
                {(
                  [
                    "fx.scope",
                    "fx.revaluationDate",
                    "fx.accountingDate",
                    "fx.status",
                    "fx.journals",
                    "fx.actions",
                  ] as const
                ).map((key) => (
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
                  run={run}
                  onLines={() => setLines(run.runId)}
                  onCancel={() => setCancelling(run)}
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
      {lines && (
        <RunLines
          key={lines}
          t={t}
          company={company}
          money={money}
          runId={lines}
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
            setCancelling(null);
            void refetchFirstPage(client, keys.runs(company));
          }}
        />
      )}
    </section>
  );
}
