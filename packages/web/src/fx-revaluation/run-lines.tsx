import { useInfiniteQuery } from "@tanstack/react-query";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { LineTable, type Money } from "./line-table.tsx";
import { fetchLinePage, keys } from "./revaluation-api.ts";
import { Problem } from "./revaluation-problem.tsx";

/** [Lines] of one run: `/:run/lines` 100 a page, [Load more] for the next (D821 11). */
export function RunLines({
  t,
  company,
  money,
  runId,
  onClose,
}: {
  t: FxRevaluationText;
  company: string;
  money: Money;
  runId: string;
  onClose: () => void;
}) {
  const pages = useInfiniteQuery({
    queryKey: keys.lines(company, runId),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchLinePage(company, runId, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const lines = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const title = t("fx.lines.title", { runId });
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && (
        <Problem t={t} error={pages.error} company={company} onRetry={pages.refetch} />
      )}
      {pages.isSuccess && (
        <LineTable t={t} company={company} money={money} lines={lines} caption={title} />
      )}
      <div className="ui-form-actions">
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
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("fx.close")}
        </button>
      </div>
    </section>
  );
}
