import {
  type DeferredTaxFigures,
  type DeferredTaxInputs,
  type DeferredTaxLoss,
  hundredths,
} from "@erp/core/contracts/deferred-tax";
import { decimalText } from "../management/page-text.ts";
import { DifferencesTable, type Shown, signedText } from "./deferred-tax-differences.tsx";
import { JournalPreview } from "./deferred-tax-journal.tsx";

type Result = DeferredTaxFigures | DeferredTaxLoss;
type Lines = readonly (readonly [key: TaxableLine | ExpenseLine, amount: string])[];
type TaxableLine = "accountingProfit" | "nonDeductibleExpenses" | "exemptIncome" | "temporary";
type ExpenseLine = "currentTax" | "deferredTaxAsset" | "deferredTaxLiability" | "deferredTax";

/** A two-column table of named lines; the last line is the total, in bold. */
function LinesTable({
  caption,
  lines,
  total,
  ...shown
}: Shown & { caption: string; lines: Lines; total: readonly [string, string] }) {
  const { t } = shown;
  return (
    <div className="card grid-wrap scroll-hint deferred-tax-lines">
      <table className="grid deferred-tax-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t("deferredTax.column.line")}</th>
            <th scope="col" className="num">
              {t("deferredTax.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map(([key, amount]) => (
            <tr key={key}>
              <th scope="row">{t(`deferredTax.line.${key}`)}</th>
              <td className="num">{amount}</td>
            </tr>
          ))}
          <tr className="deferred-tax-total">
            <th scope="row">{total[0]}</th>
            <td className="num">{total[1]}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** From profit before tax to taxable income: the permanent, then the temporary differences. */
function TaxableTable({
  inputs,
  result,
  ...shown
}: Shown & { inputs: DeferredTaxInputs; result: Result }) {
  const { language, t } = shown;
  const reversed = result.items.reduce(
    (sum, row) => sum + hundredths(row.openingDifference) - hundredths(row.closingDifference),
    0n,
  );
  const amount = (value: string) => decimalText(value, language);
  const lines: Lines = [
    ["accountingProfit", amount(inputs.accountingProfit)],
    ["nonDeductibleExpenses", amount(inputs.nonDeductibleExpenses)],
    ["exemptIncome", amount(inputs.exemptIncome)],
    ["temporary", signedText(reversed, language)],
  ];
  return (
    <LinesTable
      caption={t("deferredTax.taxableTable")}
      lines={lines}
      total={[t("deferredTax.line.taxableIncome"), amount(result.taxableIncome)]}
      {...shown}
    />
  );
}

/** Current tax, the two balances and the deferred tax, adding up to the expense. */
function ExpenseTable({ result, ...shown }: Shown & { result: DeferredTaxFigures }) {
  const { language, t } = shown;
  const amount = (value: string) => decimalText(value, language);
  const balances = ({ opening, closing, movement }: DeferredTaxFigures["deferredTaxAsset"]) =>
    t("deferredTax.balances", {
      opening: amount(opening),
      closing: amount(closing),
      movement: signedText(hundredths(movement), language),
    });
  const lines: Lines = [
    ["currentTax", amount(result.currentTax)],
    ["deferredTaxAsset", balances(result.deferredTaxAsset)],
    ["deferredTaxLiability", balances(result.deferredTaxLiability)],
    [
      "deferredTax",
      t("deferredTax.withEffect", {
        amount: amount(result.deferredTax),
        effect: t(`deferredTax.effect.${result.deferredEffect}`),
      }),
    ],
  ];
  return (
    <LinesTable
      caption={t("deferredTax.expenseTable")}
      lines={lines}
      total={[t("deferredTax.line.incomeTaxExpense"), amount(result.incomeTaxExpense)]}
      {...shown}
    />
  );
}

/** Net profit, the effective rate, and the check against profit × rate with any rounding. */
function RateCheck({ result, language, t }: Shown & { result: DeferredTaxFigures }) {
  const { theoreticalExpense, roundingDifference } = result.reconciliation;
  const rate =
    result.effectiveRate === null
      ? t("deferredTax.notApplicable")
      : `${decimalText(result.effectiveRate, language)}%`;
  return (
    <dl className="deferred-tax-summary">
      <dt>{t("deferredTax.line.netProfit")}</dt>
      <dd className="num">{decimalText(result.netProfit, language)}</dd>
      <dt>{t("deferredTax.line.effectiveRate")}</dt>
      <dd className="num">{rate}</dd>
      <dt>{t("deferredTax.rateCheckTitle")}</dt>
      <dd>
        {t("deferredTax.rateCheck", {
          theoretical: decimalText(theoreticalExpense, language),
          difference: decimalText(roundingDifference, language),
        })}
        {roundingDifference !== "0.00" && (
          <span className="deferred-tax-flag">
            <span aria-hidden="true">⚑ </span>
            {t("deferredTax.roundingNote", {
              difference: decimalText(roundingDifference, language),
            })}
          </span>
        )}
      </dd>
    </dl>
  );
}

const principles = ["Base", "Kinds", "Profit"] as const;

/**
 * FAMA-28 (D1025): the differences, the way to taxable income, then — unless it is a tax loss —
 * the expense, the rate check and the journal preview; teaching mode adds the principles.
 */
export function DeferredTaxResult({
  inputs,
  result,
  teaching,
  ...shown
}: Shown & { inputs: DeferredTaxInputs; result: Result; teaching: boolean }) {
  const { language, t } = shown;
  return (
    <>
      <DifferencesTable inputs={inputs} items={result.items} {...shown} />
      <TaxableTable inputs={inputs} result={result} {...shown} />
      {result.status === "taxLoss" ? (
        <p className="deferred-tax-flag" role="status">
          <span aria-hidden="true">⚑ </span>
          {t("deferredTax.taxLoss", { amount: decimalText(result.taxableIncome, language) })}
        </p>
      ) : (
        <>
          <ExpenseTable result={result} {...shown} />
          <RateCheck result={result} {...shown} />
          <JournalPreview journal={result.journal} {...shown} />
        </>
      )}
      {teaching && (
        <section className="card deferred-tax-stack" aria-labelledby="deferred-tax-principles">
          <h4 id="deferred-tax-principles">{t("deferredTax.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`deferredTax.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
