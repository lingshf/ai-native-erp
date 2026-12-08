import type {
  ExpectedCreditLossFigures,
  ExpectedCreditLossRefusal,
  ExpectedCreditLossRow,
} from "@erp/core/contracts/expected-credit-loss";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { ExpectedCreditLossJournal } from "./expected-credit-loss-journal.tsx";
import type { ExpectedCreditLossText } from "./expected-credit-loss-labels.ts";

export type Shown = { language: Language; t: ExpectedCreditLossText };
type Figures = Shown & { result: ExpectedCreditLossFigures };

/** Terms and their right-aligned values. */
function SummaryList({ rows }: { rows: readonly (readonly [term: string, value: string])[] }) {
  return (
    <dl className="expected-credit-loss-summary">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** FA-15's initial measurement, unchanged by impairment. */
function InitialMeasurement({ result, language, t }: Figures) {
  return (
    <section
      className="card expected-credit-loss-stack"
      aria-labelledby="expected-credit-loss-initial"
    >
      <h4 id="expected-credit-loss-initial">{t("expectedCreditLoss.initial")}</h4>
      <SummaryList
        rows={[
          [
            t("expectedCreditLoss.measure.initialAmount"),
            decimalText(result.initialAmount, language),
          ],
          [t("expectedCreditLoss.measure.couponCash"), decimalText(result.couponCash, language)],
          [
            t("expectedCreditLoss.measure.effectiveRatePercent"),
            `${result.effectiveRatePercent} %`,
          ],
        ]}
      />
    </section>
  );
}

/** The amounts after the basis label, in the table's causal order. */
const amountColumns = [
  "interestBasisAmount",
  "grossInterest",
  "interestIncome",
  "allowanceUnwinding",
  "expectedLoss",
  "impairment",
  "closingGross",
  "amortisedCost",
] as const;

/** One period: stage, the basis in words (never colour alone), then the amounts. */
function ScheduleRow({ row, language, t }: Shown & { row: ExpectedCreditLossRow }) {
  return (
    <tr data-basis={row.interestBasis}>
      <th scope="row">{row.period}</th>
      <td className="num">{row.stage}</td>
      <td>{t(`expectedCreditLoss.basis.${row.interestBasis}`)}</td>
      {amountColumns.map((key) => (
        <td key={key} className="num">
          {decimalText(row[key], language)}
        </td>
      ))}
    </tr>
  );
}

/** Periods 1..m in causal order; the table scrolls in its own frame. */
function Schedule({ result, ...shown }: Figures) {
  const { t } = shown;
  return (
    <div className="card grid-wrap scroll-hint expected-credit-loss-schedule">
      <table className="grid expected-credit-loss-table">
        <caption>{t("expectedCreditLoss.scheduleTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("expectedCreditLoss.column.period")}</th>
            <th scope="col" className="num">
              {t("expectedCreditLoss.column.stage")}
            </th>
            <th scope="col">{t("expectedCreditLoss.column.interestBasis")}</th>
            {amountColumns.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`expectedCreditLoss.column.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => (
            <ScheduleRow key={row.period} row={row} {...shown} />
          ))}
        </tbody>
      </table>
      <p className="expected-credit-loss-note">{t("expectedCreditLoss.scheduleNote")}</p>
    </div>
  );
}

const totalKeys = [
  "totalGrossInterest",
  "totalInterestIncome",
  "totalImpairment",
  "profitOrLoss",
  "closingGross",
  "closingLossAllowance",
  "closingAmortisedCost",
] as const;

/** The totals and the sentence under them (D1070 readability). */
function Totals({ result, language, t }: Figures) {
  return (
    <section
      className="card expected-credit-loss-stack"
      aria-labelledby="expected-credit-loss-totals"
    >
      <h4 id="expected-credit-loss-totals">{t("expectedCreditLoss.totals")}</h4>
      <SummaryList
        rows={totalKeys.map(
          (key) =>
            [t(`expectedCreditLoss.total.${key}`), decimalText(result[key], language)] as const,
        )}
      />
      <p className="expected-credit-loss-note">{t("expectedCreditLoss.totalsNote")}</p>
    </section>
  );
}

/** No effective rate in 0 %–100 % a period: FIN-1's reason, with no table and no entries. */
export function ExpectedCreditLossRefused({
  result,
  t,
}: Pick<Shown, "t"> & { result: ExpectedCreditLossRefusal }) {
  return (
    <p className="card expected-credit-loss-refused" role="status">
      {t(`expectedCreditLoss.refusal.${result.reason}`)}
    </p>
  );
}

const principles = ["Basis", "Scope"] as const;

/**
 * FAMA-36 (D1070): initial measurement → periods 1..m → totals → journal preview; teaching mode
 * adds why the basis follows the stage before and what is out of scope.
 */
export function ExpectedCreditLossResult({
  result,
  teaching,
  ...shown
}: Figures & { teaching: boolean }) {
  const { t } = shown;
  const lastPeriod = result.rows[result.rows.length - 1]?.period ?? 1;
  return (
    <>
      <InitialMeasurement result={result} {...shown} />
      <Schedule result={result} {...shown} />
      <Totals result={result} {...shown} />
      <ExpectedCreditLossJournal entries={result.entries} lastPeriod={lastPeriod} {...shown} />
      {teaching && (
        <section
          className="card expected-credit-loss-stack"
          aria-labelledby="expected-credit-loss-principles"
        >
          <h4 id="expected-credit-loss-principles">{t("expectedCreditLoss.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`expectedCreditLoss.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
