import {
  type ErrorCorrectionFigures,
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
  errorCorrectionTeaching,
} from "@erp/core/contracts/error-correction";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ErrorCorrectionText } from "./error-correction-labels.ts";

type Shown = { result: ErrorCorrectionFigures; language: Language; t: ErrorCorrectionText };
type Row = Exclude<keyof ErrorCorrectionFigures, "status" | "claims">;

/** The five rows D, T, N, R, U, in the result's order; each shows even when zero. */
const rows = [
  "expenseAdjustment",
  "taxExpenseReduction",
  "netProfitReduction",
  "surplusReserveReduction",
  "retainedEarningsReduction",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num erc-emphasis" : "num");

/** The two-column effect table; every amount stays on one line (rule 28). */
function EffectTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid erc-table" aria-label={t("erc.effect")}>
        <thead>
          <tr>
            <th scope="col">{t("erc.item")}</th>
            <th scope="col" className="num">
              {t("erc.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="erc-sign-note">
              {t("erc.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`erc.row.${row}`)}</th>
              <td className={amountClass(result[row])}>{decimalText(result[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-67 (D1263): the effect table, the claim sentences — the method, then the expense
 * difference — then the fixed teaching paragraph and scope note. The sentences
 * are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function ErrorCorrectionResult(shown: Shown) {
  const { result, language, t } = shown;
  const figures = errorCorrectionClaimFigures(result, (value) => decimalText(value, language));
  const sentences = errorCorrectionClaimText(language, result.claims, figures);
  return (
    <div className="erc-results-body">
      <h4>{t("erc.effect")}</h4>
      <EffectTable {...shown} />
      {sentences.map((sentence) => (
        <p key={sentence} className="erc-claim">
          {sentence}
        </p>
      ))}
      <p className="erc-note">
        {errorCorrectionTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="erc-note erc-scope">{t("erc.assume.scope")}</p>
    </div>
  );
}
