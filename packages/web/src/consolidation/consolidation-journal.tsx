import {
  type ConsolidationEntry,
  hundredths,
  money,
} from "@erp/core/contracts/consolidation-elimination";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./consolidation-result.tsx";

/** One entry: a sentence on what it eliminates, its lines with the side in words, then its totals. */
function EntryRows({ entry, language, t }: Shown & { entry: ConsolidationEntry }) {
  const amount = (value: string) => decimalText(value, language);
  const title = t(`consolidation.step.${entry.step}`);
  // Every entry balances (D1046), so the debit total is also the credit total.
  const total = amount(
    money(
      entry.lines
        .filter(({ side }) => side === "debit")
        .reduce((sum, { amount: value }) => sum + hundredths(value), 0n),
    ),
  );
  return (
    <tbody aria-label={title}>
      <tr className="consolidation-entry">
        <th scope="colgroup" colSpan={3}>
          {title}
          <span className="consolidation-note">{t(`consolidation.why.${entry.step}`)}</span>
        </th>
      </tr>
      {entry.lines.map(({ side, account, amount: value }) => (
        <tr key={`${side} ${account}`} className={`consolidation-${side}`}>
          <th scope="row">
            {t(`consolidation.side.${side}`)} {t(`consolidation.account.${account}`)}
          </th>
          <td className="num">{side === "debit" && amount(value)}</td>
          <td className="num">{side === "credit" && amount(value)}</td>
        </tr>
      ))}
      <tr className="consolidation-total">
        <th scope="row">{t("consolidation.total")}</th>
        <td className="num">{total}</td>
        <td className="num">{total}</td>
      </tr>
    </tbody>
  );
}

/** FAMA-31 (D1046): the worksheet's adjustments and eliminations in order, previewed only. */
export function JournalPreview({
  entries,
  ...shown
}: Shown & { entries: readonly ConsolidationEntry[] }) {
  const { t } = shown;
  return (
    <section className="consolidation-stack" aria-labelledby="consolidation-journal">
      <h4 id="consolidation-journal">{t("consolidation.journal")}</h4>
      <p className="consolidation-flag">{t("consolidation.previewOnly")}</p>
      <div className="card grid-wrap scroll-hint consolidation-journal">
        <table className="grid consolidation-table">
          <caption>{t("consolidation.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("consolidation.column.account")}</th>
              <th scope="col" className="num">
                {t("consolidation.column.debit")}
              </th>
              <th scope="col" className="num">
                {t("consolidation.column.credit")}
              </th>
            </tr>
          </thead>
          {entries.map((entry) => (
            <EntryRows key={entry.step} entry={entry} {...shown} />
          ))}
        </table>
      </div>
    </section>
  );
}
