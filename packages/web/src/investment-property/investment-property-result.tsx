import {
  type InvestmentPropertyFigures,
  type InvestmentPropertyYear,
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyModeNote,
} from "@erp/core/contracts/investment-property";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  InvestmentPropertyKey,
  InvestmentPropertyText,
} from "./investment-property-labels.ts";

type Shown = { result: InvestmentPropertyFigures; language: Language; t: InvestmentPropertyText };
type Column = Exclude<keyof InvestmentPropertyYear, "year">;

/** The schedule's columns in the task book's order, after the year. */
const columns = [
  ["costDepreciation", "ip.costDepreciation"],
  ["costCarrying", "ip.costCarrying"],
  ["fairValue", "ip.fairValueCol"],
  ["fairValueChange", "ip.fairValueChange"],
  ["difference", "ip.difference"],
  ["cumulative", "ip.cumulative"],
] as const satisfies readonly (readonly [Column, InvestmentPropertyKey])[];

/** A fall in fair value and a negative difference are in the accent colour (D1183). */
const emphasised = (column: Column, value: string) =>
  column !== "costCarrying" && column !== "fairValue" && value.startsWith("-");

/** One row's amounts after its header cell; the totals row leaves the year-end columns empty. */
function AmountCells({
  amounts,
  language,
}: {
  amounts: Partial<Record<Column, string>>;
  language: Language;
}) {
  return columns.map(([column]) => {
    const value = amounts[column];
    if (value === undefined) return <td key={column} />;
    return (
      <td key={column} className={emphasised(column, value) ? "num ip-emphasis" : "num"}>
        {decimalText(value, language)}
      </td>
    );
  });
}

/** Every compared year (at most 10, all rendered) and the totals row. */
function ScheduleTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid ip-table" aria-labelledby="ip-schedule">
        <thead>
          <tr>
            <th scope="col">{t("ip.year")}</th>
            {columns.map(([column, header]) => (
              <th key={column} scope="col" className="num">
                {t(header)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.schedule.map((row) => (
            <tr key={row.year}>
              <th scope="row">{t("ip.yearN", { n: row.year })}</th>
              <AmountCells amounts={row} language={language} />
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t("ip.total")}</th>
            <AmountCells amounts={result.totals} language={language} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/**
 * FAMA-54 (D1183): the year-by-year schedule, then the notes in the answer's order — the
 * cumulative comparison, the fair value falls and the fixed note on changing models (ASBE 3). The
 * notes are the shared claim wording chosen only by `result.claims` (S62 rules 23, 27, 31); the
 * page never decides a claim itself.
 */
export function InvestmentPropertyResult(shown: Shown) {
  const { result, language, t } = shown;
  const { claims } = result;
  const figures = investmentPropertyClaimFigures(result, (value) => decimalText(value, language));
  const notes = investmentPropertyClaimText(language, claims, figures);
  const shownNotes = [
    [notes.cumulative, claims.cumulative === "fvLower"],
    [notes.fvLoss, true],
    [investmentPropertyModeNote(language), false],
  ] as const;
  return (
    <div className="ip-results-body">
      <h4 id="ip-schedule">{t("ip.schedule")}</h4>
      <ScheduleTable {...shown} />
      {shownNotes
        .filter(([text]) => text !== "")
        .map(([text, emphasis]) => (
          <p key={text} className={emphasis ? "ip-note ip-emphasis" : "ip-note"}>
            {text}
          </p>
        ))}
    </div>
  );
}
