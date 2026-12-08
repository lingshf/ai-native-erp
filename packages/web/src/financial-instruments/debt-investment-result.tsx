import type {
  DebtInvestmentFigures,
  DebtInvestmentRefusal,
  DebtScheduleRow,
} from "@erp/core/contracts/debt-investment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { JournalPreview } from "./debt-investment-journal.tsx";
import type { DebtInvestmentText } from "./debt-investment-labels.ts";

export type Shown = { language: Language; t: DebtInvestmentText };
type Figures = Shown & { result: DebtInvestmentFigures };

/** Initial amount = price + transaction costs; the adjustment is its difference from face value. */
function InitialMeasurement({ result, language, t }: Figures) {
  const rows = [
    ["initialAmount", decimalText(result.initialAmount, language)],
    ["interestAdjustment", decimalText(result.interestAdjustment, language)],
    ["couponCash", decimalText(result.couponCash, language)],
    ["effectiveRatePercent", `${result.effectiveRatePercent} %`],
  ] as const;
  return (
    <section className="card debt-investment-stack" aria-labelledby="debt-investment-initial">
      <h4 id="debt-investment-initial">{t("debtInvestment.initial")}</h4>
      <dl className="debt-investment-summary">
        {rows.map(([key, value]) => (
          <div key={key}>
            <dt>{t(`debtInvestment.measure.${key}`)}</dt>
            <dd className="num">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const columns = ["opening", "interestIncome", "coupon", "amortisation", "closing"] as const;

/** Every row of the amortised-cost schedule. */
function Schedule({ result, language, t }: Figures) {
  const cell = (row: DebtScheduleRow, key: (typeof columns)[number]) =>
    decimalText(row[key], language);
  return (
    <div className="card grid-wrap scroll-hint debt-investment-schedule">
      <table className="grid debt-investment-table">
        <caption>{t("debtInvestment.scheduleTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("debtInvestment.column.period")}</th>
            {columns.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`debtInvestment.column.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.schedule.map((row) => (
            <tr key={row.period}>
              <th scope="row">{row.period}</th>
              {columns.map((key) => (
                <td key={key} className="num">
                  {cell(row, key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="debt-investment-note">{t("debtInvestment.scheduleNote")}</p>
    </div>
  );
}

/** No effective rate in 0 %–100 % a period: say why, with no schedule and no entries (D1055). */
export function DebtInvestmentRefused({
  result,
  language,
  t,
}: Shown & { result: DebtInvestmentRefusal }) {
  return (
    <p className="card debt-investment-refused" role="status">
      {t(`debtInvestment.refusal.${result.reason}`, {
        initialAmount: decimalText(result.initialAmount, language),
        undiscounted: decimalText(result.undiscountedCashFlows, language),
      })}
    </p>
  );
}

const principles = ["AmortisedCost", "Method", "Anchor", "Scope"] as const;

/**
 * FAMA-33 (D1055): the initial measurement, the schedule, the total interest income and the
 * journal preview; teaching mode adds the principles.
 */
export function DebtInvestmentResult({
  result,
  teaching,
  ...shown
}: Figures & { teaching: boolean }) {
  const { t, language } = shown;
  return (
    <>
      <InitialMeasurement result={result} {...shown} />
      <Schedule result={result} {...shown} />
      <dl className="debt-investment-summary">
        <div>
          <dt>{t("debtInvestment.totalInterestIncome")}</dt>
          <dd className="num">{decimalText(result.totalInterestIncome, language)}</dd>
        </div>
      </dl>
      <JournalPreview entries={result.entries} {...shown} />
      {teaching && (
        <section
          className="card debt-investment-stack"
          aria-labelledby="debt-investment-principles"
        >
          <h4 id="debt-investment-principles">{t("debtInvestment.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`debtInvestment.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
