import type {
  DebtInvestmentRefusal,
  FvociDebtFigures,
  FvociDebtRow,
} from "@erp/core/contracts/fvoci-debt";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { FvociDebtJournal } from "./fvoci-debt-journal.tsx";
import type { FvociDebtText } from "./fvoci-debt-labels.ts";

export type Shown = { language: Language; t: FvociDebtText };
type Figures = Shown & { result: FvociDebtFigures };

/** Terms and their right-aligned values. */
function SummaryList({ rows }: { rows: readonly (readonly [term: string, value: string])[] }) {
  return (
    <dl className="fvoci-debt-summary">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Initial amount = price + transaction costs; FIN-1's measurement, unchanged. */
function InitialMeasurement({ result, language, t }: Figures) {
  const money = (value: string) => decimalText(value, language);
  return (
    <section className="card fvoci-debt-stack" aria-labelledby="fvoci-debt-initial">
      <h4 id="fvoci-debt-initial">{t("fvociDebt.initial")}</h4>
      <SummaryList
        rows={[
          [t("fvociDebt.measure.initialAmount"), money(result.initialAmount)],
          [t("fvociDebt.measure.interestAdjustment"), money(result.interestAdjustment)],
          [t("fvociDebt.measure.couponCash"), money(result.couponCash)],
          [t("fvociDebt.measure.effectiveRatePercent"), `${result.effectiveRatePercent} %`],
        ]}
      />
    </section>
  );
}

const columns = [
  "opening",
  "interestIncome",
  "amortisation",
  "closing",
  "fairValue",
  "fairValueChange",
  "accumulatedOci",
] as const;

/** Periods 1..d: FIN-1's amortised cost, then fair value, its change and the accumulated OCI. */
function Schedule({ result, language, t }: Figures) {
  const cell = (row: FvociDebtRow, key: (typeof columns)[number]) =>
    decimalText(row[key], language);
  return (
    <div className="card grid-wrap scroll-hint fvoci-debt-schedule">
      <table className="grid fvoci-debt-table">
        <caption>{t("fvociDebt.scheduleTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("fvociDebt.column.period")}</th>
            {columns.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`fvociDebt.column.${key}`)}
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
      <p className="fvoci-debt-note">{t("fvociDebt.scheduleNote")}</p>
    </div>
  );
}

const disposalKeys = [
  "price",
  "amortisedCost",
  "carryingAmount",
  "ociReclassified",
  "totalGain",
] as const;

/** Revalued to the price, then derecognised: the reclassification is the total gain. */
function Disposal({ result, language, t }: Figures) {
  const { disposal } = result;
  return (
    <section className="card fvoci-debt-stack" aria-labelledby="fvoci-debt-disposal">
      <h4 id="fvoci-debt-disposal">{t("fvociDebt.disposal", { period: disposal.period })}</h4>
      <SummaryList
        rows={disposalKeys.map(
          (key) => [t(`fvociDebt.disposal.${key}`), decimalText(disposal[key], language)] as const,
        )}
      />
      <p className="fvoci-debt-note">{t("fvociDebt.disposalNote")}</p>
    </section>
  );
}

/** No effective rate in 0 %–100 % a period: say why, with no table and no entries (D1059). */
export function FvociDebtRefused({
  result,
  language,
  t,
}: Shown & { result: DebtInvestmentRefusal }) {
  return (
    <p className="card fvoci-debt-refused" role="status">
      {t(`fvociDebt.refusal.${result.reason}`, {
        initialAmount: decimalText(result.initialAmount, language),
        undiscounted: decimalText(result.undiscountedCashFlows, language),
      })}
    </p>
  );
}

const principles = [
  "Classification",
  "Accumulated",
  "Reclassification",
  "Equity",
  "Scope",
] as const;

/**
 * FAMA-34 (D1059): initial measurement → periods 1..d → interest income → disposal → journal
 * preview; teaching mode adds the principles.
 */
export function FvociDebtResult({ result, teaching, ...shown }: Figures & { teaching: boolean }) {
  const { t, language } = shown;
  return (
    <>
      <InitialMeasurement result={result} {...shown} />
      <Schedule result={result} {...shown} />
      <SummaryList
        rows={[
          [t("fvociDebt.totalInterestIncome"), decimalText(result.totalInterestIncome, language)],
        ]}
      />
      <Disposal result={result} {...shown} />
      <FvociDebtJournal entries={result.entries} {...shown} />
      {teaching && (
        <section className="card fvoci-debt-stack" aria-labelledby="fvoci-debt-principles">
          <h4 id="fvoci-debt-principles">{t("fvociDebt.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`fvociDebt.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
