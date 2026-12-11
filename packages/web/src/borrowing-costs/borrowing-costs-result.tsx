import {
  type BorrowingCostsFigures,
  borrowingCostsClaimText,
} from "@erp/core/contracts/borrowing-costs";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BorrowingCostsKey, BorrowingCostsText } from "./borrowing-costs-labels.ts";

type Shown = { result: BorrowingCostsFigures; language: Language; t: BorrowingCostsText };
type Row = readonly [label: BorrowingCostsKey, value: string, emphasis?: boolean];
type Amount = Exclude<
  {
    [Key in keyof BorrowingCostsFigures]: BorrowingCostsFigures[Key] extends string ? Key : never;
  }[keyof BorrowingCostsFigures],
  "status"
>;

/** A small two-column table of figures, named by the heading before it. */
function FigureTable({ id, rows, t }: { id: string; rows: readonly Row[]; t: BorrowingCostsText }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid bc-table" aria-labelledby={id}>
        <tbody>
          {rows.map(([label, value, emphasis]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td className={emphasis ? "num bc-emphasis" : "num"}>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The claim notes under a table; `emphasis` marks a note in the accent colour. */
function Notes({ notes, emphasis = false }: { notes: readonly string[]; emphasis?: boolean }) {
  return notes
    .filter((note) => note !== "")
    .map((note) => (
      <p key={note} className={emphasis ? "bc-note bc-emphasis" : "bc-note"}>
        {note}
      </p>
    ));
}

/** The table's amounts, or "not applicable" for each when the borrowing does not exist. */
function amountRows(
  { result, language, t }: Shown,
  rows: readonly (readonly [BorrowingCostsKey, Amount])[],
  applies: boolean,
): Row[] {
  return rows.map(([label, key]) => [
    label,
    applies ? decimalText(result[key], language) : t("bc.notApplicable"),
  ]);
}

function periodRows({ result, t }: Shown): Row[] {
  const suspended = result.suspendedMonths;
  return [
    ["bc.figure.capitalisedMonths", t("bc.months", { k: result.capitalisedMonths })],
    [
      "bc.figure.suspendedMonths",
      suspended.length ? t("bc.monthList", { months: suspended.join(", ") }) : t("bc.none"),
      suspended.length > 0,
    ],
  ];
}

function generalRows(shown: Shown): Row[] {
  const rate = shown.result.capitalisationRate;
  const amounts = (rows: readonly (readonly [BorrowingCostsKey, Amount])[]) =>
    amountRows(shown, rows, rate !== null);
  return [
    ...amounts([["bc.figure.generalInterest", "generalInterest"]]),
    ["bc.figure.rate", rate === null ? shown.t("bc.notApplicable") : `${rate}%`],
    ...amounts([
      ["bc.figure.weightedExcess", "weightedExcess"],
      ["bc.figure.generalCapitalised", "generalCapitalised"],
      ["bc.figure.generalExpensed", "generalExpensed"],
    ]),
  ];
}

/**
 * FAMA-50 (D1149): the result in the answer's order — the period and its suspension, the
 * specific borrowing, the general borrowings, then the totals. Each table's notes are the
 * shared claim wording chosen only by `result.claims` (S62 rules 23, 27, 31); the page never
 * decides a claim itself. Suspended months and the interest cap are in the accent colour.
 */
export function BorrowingCostsResult(shown: Shown) {
  const { result, language, t } = shown;
  const notes = borrowingCostsClaimText(language, result.claims, {
    capitalisedMonths: result.capitalisedMonths,
    idleIncome: decimalText(result.idleIncome, language),
  });
  const specific = amountRows(
    shown,
    [
      ["bc.figure.specificInterest", "specificInterest"],
      ["bc.figure.periodInterest", "periodInterest"],
      ["bc.figure.idleIncome", "idleIncome"],
      ["bc.figure.specificCapitalised", "specificCapitalised"],
      ["bc.figure.specificExpensed", "specificExpensed"],
    ],
    result.claims.specific === "present",
  );
  const totals = amountRows(
    shown,
    [
      ["bc.figure.totalCapitalised", "totalCapitalised"],
      ["bc.figure.totalExpensed", "totalExpensed"],
    ],
    true,
  );
  return (
    <div className="bc-results-body">
      <h4 id="bc-period-table">{t("bc.period")}</h4>
      <FigureTable id="bc-period-table" t={t} rows={periodRows(shown)} />
      <Notes notes={notes.period} />
      <h4 id="bc-specific-table">{t("bc.specific")}</h4>
      <FigureTable id="bc-specific-table" t={t} rows={specific} />
      <Notes notes={notes.specific} />
      <h4 id="bc-general-table">{t("bc.general")}</h4>
      <FigureTable id="bc-general-table" t={t} rows={generalRows(shown)} />
      <Notes notes={notes.general} emphasis={result.claims.general === "capped"} />
      <h4 id="bc-totals-table">{t("bc.totals")}</h4>
      <FigureTable id="bc-totals-table" t={t} rows={totals} />
    </div>
  );
}
