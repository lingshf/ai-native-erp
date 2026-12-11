import {
  type CashBudgetFigures,
  type CashBudgetQuarter,
  cashBudgetClaims,
} from "@erp/core/contracts/cash-budget";
import type { Language } from "../ui/labels.ts";
import type { CashText } from "./cash-budget-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { result: CashBudgetFigures; language: Language; t: CashText };
type Row = "collections" | "payments" | "disbursements" | "beforeFinancing";
type FinancingRow = "borrowed" | "repaid" | "interest" | "ending";

/** The quarterly table's rows in the order cash moves, each with its year figure. */
function rowsOf(result: CashBudgetFigures) {
  const { totals, display } = result;
  return [
    ["collections", totals.collections],
    ["payments", display.totals.payments],
    ["disbursements", totals.disbursements],
    ["beforeFinancing", undefined],
    ["borrowed", totals.borrowed],
    ["repaid", totals.repaid],
    ["interest", totals.interest],
    ["ending", result.endingCash],
  ] as const satisfies readonly (readonly [Row | FinancingRow, string | undefined])[];
}

const negative = (value: string) => value.startsWith("-");

/** Quarters across, the year last; a negative balance before financing shows red. */
function QuarterTable({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const cell = (row: Row | FinancingRow, quarter: CashBudgetQuarter) => quarter[row];
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid cash-table" aria-labelledby="cash-results">
        <thead>
          <tr>
            <th scope="col">{t("cash.column.item")}</th>
            {result.quarters.map(({ quarter }) => (
              <th key={quarter} scope="col" className="num">
                {t("cash.quarter", { n: quarter })}
              </th>
            ))}
            <th scope="col" className="num">
              {t("cash.column.year")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rowsOf(result).map(([row, year]) => (
            <tr key={row} className={row === "ending" ? "cash-total" : undefined}>
              <th scope="row">{t(`cash.row.${row}`)}</th>
              {result.quarters.map((quarter) => {
                const value = cell(row, quarter);
                const red = row === "beforeFinancing" && negative(value);
                return (
                  <td key={quarter.quarter} className={red ? "num cash-negative" : "num"}>
                    {amount(value)}
                  </td>
                );
              })}
              <td className="num">{year === undefined ? "—" : amount(year)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="cash-note cash-table-note">{t("cash.negative")}</p>
    </div>
  );
}

/** Each part of a loan repaid, earliest loan first, with the quarters its interest covers. */
function Repayments({ result, language, t }: Shown) {
  const parts = result.quarters.flatMap(({ quarter, repayments }) =>
    repayments.map((part) => ({ quarter, ...part })),
  );
  if (parts.length === 0) return <p className="cash-note">{t("cash.noRepayment")}</p>;
  return (
    <ul className="cash-figures">
      {parts.map(({ quarter, borrowedIn, principal, interest }) => (
        <li key={`${quarter}-${borrowedIn}`}>
          {t("cash.repayment", {
            n: quarter,
            from: borrowedIn,
            principal: decimalText(principal, language),
            interest: decimalText(interest, language),
            quarters: quarter - borrowedIn + 1,
          })}
        </li>
      ))}
    </ul>
  );
}

/** Nothing owed at year end, decided by `cashBudgetClaims` as for ✦ (D1136's claim gate, D1144). */
function SettledNote({ result, t }: Omit<Shown, "language">) {
  const { allRepaid, noBorrowing } = cashBudgetClaims(result);
  if (allRepaid) return <p className="cash-note">{t("cash.noOutstanding")}</p>;
  if (noBorrowing) return <p className="cash-note">{t("cash.noLoan")}</p>;
  return null;
}

/** Closing balances and each loan still owed; its accrued interest is shown, never paid from cash. */
function YearEnd({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const rows = [
    ["receivables", t("cash.closingReceivables"), result.closingReceivables],
    ["payables", t("cash.closingPayables"), result.closingPayables],
    ...result.outstanding.flatMap(({ borrowedIn, principal, accruedInterest }) => [
      [`loan-${borrowedIn}`, t("cash.outstanding", { n: borrowedIn }), principal],
      [`accrued-${borrowedIn}`, t("cash.accrued"), accruedInterest],
    ]),
  ];
  return (
    <>
      <div className="card grid-wrap scroll-hint">
        <table className="grid cash-table cash-year-end" aria-labelledby="cash-year-end">
          <tbody>
            {rows.map(([key, label, value]) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td className="num">{amount(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SettledNote result={result} t={t} />
    </>
  );
}

/** The three identities with this result's figures, each checkable by hand. */
function Identities({ result, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const { totals, display } = result;
  return (
    <ul className="cash-figures">
      <li>
        {t("cash.identity.receivables", {
          closing: amount(result.closingReceivables),
          opening: amount(display.opening.receivables),
          sales: amount(display.totals.sales),
          collections: amount(totals.collections),
        })}
      </li>
      <li>
        {t("cash.identity.payables", {
          closing: amount(result.closingPayables),
          opening: amount(display.opening.payables),
          purchases: amount(display.totals.purchases),
          payments: amount(display.totals.payments),
        })}
      </li>
      <li>
        {t("cash.identity.cash", {
          closing: amount(result.endingCash),
          opening: amount(display.opening.cash),
          collections: amount(totals.collections),
          disbursements: amount(totals.disbursements),
          borrowed: amount(totals.borrowed),
          repaid: amount(totals.repaid),
          interest: amount(totals.interest),
        })}
      </li>
    </ul>
  );
}

/** FAMA-47 (D1136): the four quarters, each loan repaid, what is owed at year end, the identities. */
export function CashBudgetResult(props: Shown) {
  return (
    <div className="cash-results-body">
      <QuarterTable {...props} />
      <h4 id="cash-repayments">{props.t("cash.repayments")}</h4>
      <Repayments {...props} />
      <h4 id="cash-year-end">{props.t("cash.yearEnd")}</h4>
      <YearEnd {...props} />
      <h4 id="cash-identities">{props.t("cash.identities")}</h4>
      <Identities {...props} />
    </div>
  );
}
