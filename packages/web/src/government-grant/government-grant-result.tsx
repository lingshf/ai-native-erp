import {
  type GovernmentGrantAmounts,
  type GovernmentGrantFigures,
  type GovernmentGrantInput,
  governmentGrantClaimText,
  governmentGrantResidual,
} from "@erp/core/contracts/government-grant";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { GovernmentGrantKey, GovernmentGrantText } from "./government-grant-labels.ts";

type Shown = { result: GovernmentGrantFigures; language: Language; t: GovernmentGrantText };

/** The schedule's columns in the task book's order, after the year. */
const columns = [
  ["grossDepreciation", "gg.grossDepreciation"],
  ["release", "gg.release"],
  ["grossNet", "gg.grossNet"],
  ["netDepreciation", "gg.netDepreciation"],
  ["difference", "gg.difference"],
] as const satisfies readonly (readonly [keyof GovernmentGrantAmounts, GovernmentGrantKey])[];

const isZero = (value: string) => /^-?0\.00$/u.test(value);
/** A non-zero difference and a negative gross-method net are in the accent colour (D1173). */
function emphasised(column: keyof GovernmentGrantAmounts, value: string) {
  if (column === "difference") return !isZero(value);
  return column === "grossNet" && value.startsWith("-");
}

/** One row's five amounts after its header cell. */
function AmountCells({
  amounts,
  language,
}: {
  amounts: GovernmentGrantAmounts;
  language: Language;
}) {
  return columns.map(([column]) => {
    const value = amounts[column];
    return (
      <td key={column} className={emphasised(column, value) ? "num gg-emphasis" : "num"}>
        {decimalText(value, language)}
      </td>
    );
  });
}

/** Every year of the life (at most 50, all rendered) and the totals row. */
function ScheduleTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid gg-table" aria-labelledby="gg-schedule">
        <thead>
          <tr>
            <th scope="col">{t("gg.year")}</th>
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
              <th scope="row">{t("gg.yearN", { n: row.year })}</th>
              <AmountCells amounts={row} language={language} />
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t("gg.total")}</th>
            <AmountCells amounts={result.totals} language={language} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/**
 * FAMA-52 (D1173): the year-by-year schedule, then the notes in the answer's order — the effect,
 * a negative gross-method net and the coverage. The notes are the shared claim wording chosen only
 * by `result.claims` (S62 rules 23, 27, 31); the page never decides a claim itself.
 */
export function GovernmentGrantResult(shown: Shown & { input: GovernmentGrantInput }) {
  const { result, input, language, t } = shown;
  const { claims } = result;
  const notes = governmentGrantClaimText(language, claims, {
    netBase: decimalText(result.totals.netDepreciation, language),
    residual: decimalText(governmentGrantResidual(input), language),
  });
  const shownNotes = [
    [notes.effect, claims.effect === "roundingOnly"],
    [notes.grossNegative, true],
    [notes.coverage, claims.coverage === "full"],
  ] as const;
  return (
    <div className="gg-results-body">
      <h4 id="gg-schedule">{t("gg.schedule")}</h4>
      <ScheduleTable {...shown} />
      {shownNotes
        .filter(([text]) => text !== "")
        .map(([text, emphasis]) => (
          <p key={text} className={emphasis ? "gg-note gg-emphasis" : "gg-note"}>
            {text}
          </p>
        ))}
    </div>
  );
}
