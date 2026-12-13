import { useInfiniteQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type Reconciliation, bankKeys, fetchReconciliation } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError } from "./bank-shared.tsx";
import { reconcileStatus } from "./match-judgment.ts";

// FG26-B §7, read only: B_end, T_out, T_ahead and the difference, the outstanding items 100 a
// page, and the lines still to book. Completing the reconciliation is FG26-C.

type Shown = { t: BankText; language: Language };
type Outstanding = Reconciliation["outstanding"][number];
const outstandingColumns = ["entryDate", "amount", "sourceRef", "memo"] as const;

function Figures({ figures, t, language }: Shown & { figures: Reconciliation }) {
  const rows: [string, ReactNode][] = [
    [t("bankStatement.reconcile.bEnd"), decimalText(figures.bEnd, language)],
    [t("bankStatement.reconcile.tOut"), decimalText(figures.tOut, language)],
    [t("bankStatement.reconcile.tAhead"), decimalText(figures.tAhead, language)],
    [t("bankStatement.reconcile.difference"), decimalText(figures.difference, language)],
  ];
  return (
    <>
      <dl className="bank-facts">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>{reconcileStatus(figures, t, language).text}</p>
    </>
  );
}

function OutstandingTable({ items, t, language }: Shown & { items: readonly Outstanding[] }) {
  if (!items.length) return <p>{t("bankStatement.reconcile.noOutstanding")}</p>;
  return (
    <div className="grid-wrap">
      <table className="grid" aria-labelledby="bank-outstanding">
        <thead>
          <tr>
            {outstandingColumns.map((column) => (
              <th key={column} scope="col">
                {t(`bankStatement.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={`${item.entryId}:${item.journalLineNo}`}>
              <td>{item.date}</td>
              <td className="num">{decimalText(item.amount, language)}</td>
              <td>{item.sourceRef}</td>
              <td>{item.memo}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToBook({ lineNos, t, language }: Shown & { lineNos: readonly number[] }) {
  if (!lineNos.length) return <p>{t("bankStatement.reconcile.noneToBook")}</p>;
  const lines = lineNos.join(language === "zh" ? "、" : ", ");
  return <p>{t("bankStatement.reconcile.toBookLines", { lines })}</p>;
}

export function ReconciliationPanel({
  company,
  statementId,
  t,
  language,
}: Shown & { company: string; statementId: string }) {
  const pages = useInfiniteQuery({
    queryKey: bankKeys.reconciliation(company, statementId),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      fetchReconciliation(company, statementId, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const first = pages.data?.pages[0];
  const outstanding = pages.data?.pages.flatMap((page) => page.outstanding) ?? [];
  return (
    <section aria-labelledby="bank-reconcile">
      <h3 id="bank-reconcile">{t("bankStatement.reconcile.title")}</h3>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      <ActionError error={pages.error} retry={() => void pages.refetch()} t={t} />
      {first && (
        <>
          <Figures figures={first} t={t} language={language} />
          <h4 id="bank-outstanding">{t("bankStatement.reconcile.outstanding")}</h4>
          <OutstandingTable items={outstanding} t={t} language={language} />
          {pages.hasNextPage && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pages.isFetchingNextPage}
              onClick={() => void pages.fetchNextPage()}
            >
              {t("bankStatement.loadMore")}
            </button>
          )}
          <h4>{t("bankStatement.reconcile.toBook")}</h4>
          <ToBook lineNos={first.unmatchedLines} t={t} language={language} />
        </>
      )}
    </section>
  );
}
