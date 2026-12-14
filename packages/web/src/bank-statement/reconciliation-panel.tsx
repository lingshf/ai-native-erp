import { useInfiniteQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { decimalText } from "../management/page-text.ts";
import { TeachingTip } from "../ui/components/index.tsx";
import type { Language } from "../ui/labels.ts";
import { type Reconciliation, bankKeys, fetchReconciliation } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError, LoadMore } from "./bank-shared.tsx";
import type { ReconcileJudgment } from "./match-judgment.ts";

// FG26-B §7, C §6, §11: B_end, T_out, T_ahead and the difference with the sentence they warrant,
// the identity behind them in teaching mode, the outstanding items 100 a page — those reversed or
// corrected apart, as no bank line will come for them — and the lines still to book.

type Shown = { t: BankText; language: Language };
type Outstanding = Reconciliation["outstanding"][number];
const outstandingColumns = ["entryDate", "amount", "sourceRef", "memo"] as const;

/** The reconciliation's pages; the detail reads it once and judges it once (rule 33). */
export function useReconciliation(company: string, statementId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: bankKeys.reconciliation(company, statementId),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      fetchReconciliation(company, statementId, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled,
  });
}
export type ReconciliationPages = ReturnType<typeof useReconciliation>;

function Figures({ figures, t, language }: Shown & { figures: Reconciliation }) {
  const rows: [string, ReactNode][] = [
    [t("bankStatement.reconcile.bEnd"), decimalText(figures.bEnd, language)],
    [t("bankStatement.reconcile.tOut"), decimalText(figures.tOut, language)],
    [t("bankStatement.reconcile.tAhead"), decimalText(figures.tAhead, language)],
    [t("bankStatement.reconcile.difference"), decimalText(figures.difference, language)],
  ];
  return (
    <dl className="bank-facts">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function OutstandingTable({
  items,
  labelId,
  t,
  language,
}: Shown & { items: readonly Outstanding[]; labelId: string }) {
  return (
    <div className="grid-wrap">
      <table className="grid" aria-labelledby={labelId}>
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

/** §6: items still awaiting the bank, then the reversed or corrected ones no bank line will meet. */
function OutstandingGroups({ items, t, language }: Shown & { items: readonly Outstanding[] }) {
  const awaiting = items.filter((item) => !item.settled);
  const settled = items.filter((item) => item.settled);
  return (
    <>
      <h4 id="bank-outstanding">{t("bankStatement.reconcile.outstanding")}</h4>
      {awaiting.length ? (
        <OutstandingTable items={awaiting} labelId="bank-outstanding" t={t} language={language} />
      ) : (
        <p>{t("bankStatement.reconcile.noOutstanding")}</p>
      )}
      {settled.length > 0 && (
        <>
          <h4 id="bank-settled">{t("bankStatement.reconcile.settled")}</h4>
          <OutstandingTable items={settled} labelId="bank-settled" t={t} language={language} />
        </>
      )}
    </>
  );
}

function ToBook({ lineNos, t, language }: Shown & { lineNos: readonly number[] }) {
  if (!lineNos.length) return <p>{t("bankStatement.reconcile.noneToBook")}</p>;
  const lines = lineNos.join(language === "zh" ? "、" : ", ");
  return <p>{t("bankStatement.reconcile.toBookLines", { lines })}</p>;
}

export function ReconciliationPanel({
  pages,
  judgment,
  teaching,
  t,
  language,
}: Shown & { pages: ReconciliationPages; judgment: ReconcileJudgment; teaching: boolean }) {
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
          <p>{judgment.sentence}</p>
          <TeachingTip teaching={teaching} title={t("bankStatement.reconcile.identityTitle")}>
            {t("bankStatement.reconcile.identity")}
          </TeachingTip>
          <OutstandingGroups items={outstanding} t={t} language={language} />
          <LoadMore pages={pages} t={t} />
          <h4>{t("bankStatement.reconcile.toBook")}</h4>
          <ToBook lineNos={first.unmatchedLines} t={t} language={language} />
        </>
      )}
    </section>
  );
}
