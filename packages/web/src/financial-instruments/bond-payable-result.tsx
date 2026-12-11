import {
  type BondPayableFigures,
  type BondPayableRefusal,
  type BondPayableRow,
  type BondPayableSide,
  bondPayableClaims,
} from "@erp/core/contracts/bond-payable";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { JournalPreview } from "./bond-payable-journal.tsx";
import type { BondPayableKey, BondPayableText } from "./bond-payable-labels.ts";

export type Shown = { language: Language; t: BondPayableText };
type Figures = Shown & { result: BondPayableFigures };
type MeasureKey =
  Extract<BondPayableKey, `bondPayable.measure.${string}`> extends `bondPayable.measure.${infer K}`
    ? K
    : never;
type Measure = readonly [key: MeasureKey, value: string];

/** A signed interest adjustment as text: its side in words, never by colour alone (D1077 AC3). */
function sided(amount: string, side: BondPayableSide, { language, t }: Shown) {
  if (side === "none") return decimalText("0.00", language);
  const shown = decimalText(amount.replace(/^-/u, ""), language);
  return t(`bondPayable.side.${side}`, { amount: shown });
}

/** One block of the results: a heading over label and amount pairs. */
function Measures({
  id,
  rows,
  t,
}: {
  id: "split" | "conversion";
  rows: readonly Measure[];
  t: BondPayableText;
}) {
  return (
    <section className="card bond-payable-stack" aria-labelledby={`bond-payable-${id}`}>
      <h4 id={`bond-payable-${id}`}>{t(`bondPayable.section.${id}`)}</h4>
      <dl className="bond-payable-summary">
        {rows.map(([key, value]) => (
          <div key={key}>
            <dt>{t(`bondPayable.measure.${key}`)}</dt>
            <dd className="num">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const columns = ["opening", "interestExpense", "coupon", "amortisation", "closing"] as const;

/** Periods 1 to c of the amortised-cost schedule, with the interest-expense rule below it. */
function Schedule({ result, language, t }: Figures) {
  const cell = (row: BondPayableRow, key: (typeof columns)[number]) =>
    decimalText(row[key], language);
  return (
    <section className="bond-payable-stack" aria-labelledby="bond-payable-amortisation">
      <h4 id="bond-payable-amortisation">{t("bondPayable.section.amortisation")}</h4>
      <div className="card grid-wrap scroll-hint bond-payable-schedule">
        <table className="grid bond-payable-table">
          <caption>{t("bondPayable.scheduleTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("bondPayable.column.period")}</th>
              {columns.map((key) => (
                <th key={key} scope="col" className="num">
                  {t(`bondPayable.column.${key}`)}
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
        <p className="bond-payable-note">{t("bondPayable.scheduleNote")}</p>
      </div>
    </section>
  );
}

/** Which refusal: E = 0 (an ordinary bond), E < 0 (the split fails) or too much share capital. */
const refusalKey = (result: BondPayableRefusal) =>
  result.reason === "share_capital_exceeds"
    ? "shareCapitalExceeds"
    : bondPayableClaims(result).equity === "zero"
      ? "noEquity"
      : "splitFails";

/** No split or no conversion: say why, read out by `role="alert"` (D1077 ③). */
export function BondPayableRefused({
  result,
  language,
  t,
}: Shown & { result: BondPayableRefusal }) {
  return (
    <p className="card bond-payable-refused" role="alert">
      {t(`bondPayable.refusal.${refusalKey(result)}`, {
        carrying: decimalText(result.carryingAtConversion, language),
        equity: decimalText(result.equityComponent, language),
      })}
    </p>
  );
}

const principles = ["Split", "Effective", "Conversion", "Mirror"] as const;

/** FAMA-37 (D1077): split, then amortisation, then conversion; the journal; teaching adds the principles. */
export function BondPayableResult({ result, teaching, ...shown }: Figures & { teaching: boolean }) {
  const { t, language } = shown;
  const amount = (value: string) => decimalText(value, language);
  const claims = bondPayableClaims(result);
  const split: readonly Measure[] = [
    ["liabilityComponent", amount(result.liabilityComponent)],
    ["equityComponent", amount(result.equityComponent)],
    ["interestAdjustment", sided(result.interestAdjustment, claims.interestAdjustment, shown)],
    ["couponCash", amount(result.couponCash)],
    ["marketRatePercent", `${result.marketRatePercent} %`],
  ];
  const conversion: readonly Measure[] = [
    ["totalInterestExpense", amount(result.totalInterestExpense)],
    ["carryingAtConversion", amount(result.carryingAtConversion)],
    [
      "interestAdjustmentAtConversion",
      sided(result.interestAdjustmentAtConversion, claims.interestAdjustmentAtConversion, shown),
    ],
    ["shareCapital", amount(result.shareCapital)],
    ["capitalReserve", amount(result.capitalReserve)],
  ];
  return (
    <>
      <Measures id="split" rows={split} t={t} />
      <Schedule result={result} {...shown} />
      <Measures id="conversion" rows={conversion} t={t} />
      <JournalPreview
        entries={result.entries}
        conversionPeriod={result.conversionPeriod}
        {...shown}
      />
      {teaching && (
        <section className="card bond-payable-stack" aria-labelledby="bond-payable-principles">
          <h4 id="bond-payable-principles">{t("bondPayable.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`bondPayable.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
