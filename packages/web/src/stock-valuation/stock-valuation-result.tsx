import {
  type StockValuationFigures,
  type StockValuationInput,
  type StockValuationRuleCode,
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationFieldText,
  stockValuationTeaching,
} from "@erp/core/contracts/stock-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { StockValuationText } from "./stock-valuation-labels.ts";

type Shown = { result: StockValuationFigures; language: Language; t: StockValuationText };
type Row = Exclude<keyof StockValuationFigures, "status" | "claims"> | "price";

/** The four rows D1 … D in the task book's order; P is the input. Each shows even when zero. */
const rows = [
  "nextDividend",
  "shareValue",
  "price",
  "valueLessPrice",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num sv-emphasis" : "num");

/** The valuation table; every amount stays on one line (rule 28). */
function ValuationTable({
  amounts,
  language,
  t,
}: Omit<Shown, "result"> & { amounts: Record<Row, string> }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid sv-table" aria-label={t("sv.valuationTable")}>
        <thead>
          <tr>
            <th scope="col">{t("sv.item")}</th>
            <th scope="col" className="num">
              {t("sv.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="sv-sign-note">
              {t("sv.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`sv.row.${row}`)}</th>
              <td className={amountClass(amounts[row])}>{decimalText(amounts[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-72 (D1290): the valuation table, the claim sentences — the growth model, then the purchase
 * decision — then the fixed teaching paragraph and the exact-dividend note. The sentences are the
 * shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function StockValuationResult({ input, ...shown }: Shown & { input: StockValuationInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const price = stockValuationFieldText(input.price);
  const rates = {
    growthRate: stockValuationFieldText(input.growthRate),
    requiredReturn: stockValuationFieldText(input.requiredReturn),
  };
  const sentences = stockValuationClaimText(
    language,
    result.claims,
    stockValuationClaimFigures(result, { ...rates, price }, format),
  );
  return (
    <div className="sv-results-body">
      <h4>{t("sv.valuationTable")}</h4>
      <ValuationTable amounts={{ ...result, price }} language={language} t={t} />
      {sentences.map((sentence) => (
        <p key={sentence} className="sv-claim">
          {sentence}
        </p>
      ))}
      <p className="sv-note">
        {stockValuationTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="sv-note sv-exact">{t("sv.exact")}</p>
    </div>
  );
}

/** D1290: the broken whole-set rule, shown instead of the result. */
export function StockValuationRules({
  rules,
  t,
}: {
  rules: readonly StockValuationRuleCode[];
  t: StockValuationText;
}) {
  return (
    <ul className="sv-rules">
      {rules.map((code) => (
        <li key={code}>{t(`sv.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
