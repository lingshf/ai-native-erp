import { useInfiniteQuery } from "@tanstack/react-query";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Preferences } from "../ui/index.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { LineTable, type Money } from "./line-table.tsx";
import { type Run, fetchLinePage, keys } from "./revaluation-api.ts";
import { Problem } from "./revaluation-problem.tsx";

/**
 * [Lines] of one run: `/:run/lines` 100 a page, [Load more] for the next (D821 11). AI-12 (D894):
 * "✦ AI interpretation" of the recorded run, in its revaluation month; the history keys this
 * section by run, so another run starts a fresh panel.
 */
export function RunLines({
  t,
  company,
  money,
  run: { runId, revaluationDate },
  preferences: { language, teaching },
  onClose,
}: {
  t: FxRevaluationText;
  company: string;
  money: Money;
  run: Run;
  preferences: Preferences;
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
      <InterpretButton
        target={{
          company,
          month: revaluationDate.slice(0, 7),
          scope: { kind: "fxRevaluation", runId },
        }}
        teaching={teaching}
        language={language}
      />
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
