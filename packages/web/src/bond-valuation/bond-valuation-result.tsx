import {
  type BondValuationFigures,
  type BondValuationInput,
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationFieldText,
  bondValuationTeaching,
} from "@erp/core/contracts/bond-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BondValuationText } from "./bond-valuation-labels.ts";

type Shown = { result: BondValuationFigures; language: Language; t: BondValuationText };
type Row = Exclude<keyof BondValuationFigures, "status" | "claims"> | "price";

/** The six rows I … D in the task book's order; P is the input. Each shows even when zero. */
const rows = [
  "annualInterest",
  "interestPresentValue",
  "principalPresentValue",
  "bondValue",
  "price",
  "valueLessPrice",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num bv-emphasis" : "num");

/** The valuation table; every amount stays on one line (rule 28). */
function ValuationTable({
  amounts,
  language,
  t,
}: Omit<Shown, "result"> & { amounts: Record<Row, string> }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid bv-table" aria-label={t("bv.valuationTable")}>
        <thead>
          <tr>
            <th scope="col">{t("bv.item")}</th>
            <th scope="col" className="num">
              {t("bv.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="bv-sign-note">
              {t("bv.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`bv.row.${row}`)}</th>
              <td className={amountClass(amounts[row])}>{decimalText(amounts[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-71 (D1285): the valuation table, the claim sentences — pricing against face value, then
 * the purchase decision — then the fixed teaching paragraph and the exact-discounting note. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function BondValuationResult({ input, ...shown }: Shown & { input: BondValuationInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const faceValue = bondValuationFieldText("faceValue", input.faceValue);
  const price = bondValuationFieldText("price", input.price);
  const sentences = bondValuationClaimText(
    language,
    result.claims,
    bondValuationClaimFigures(result, { faceValue, price }, format),
  );
  return (
    <div className="bv-results-body">
      <h4>{t("bv.valuationTable")}</h4>
      <ValuationTable amounts={{ ...result, price }} language={language} t={t} />
      {sentences.map((sentence) => (
        <p key={sentence} className="bv-claim">
          {sentence}
        </p>
      ))}
      <p className="bv-note">
        {bondValuationTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="bv-note bv-exact">{t("bv.exact")}</p>
    </div>
  );
}
