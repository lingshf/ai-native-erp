import {
  type SubsequentEventsFigures,
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
  subsequentEventsTeaching,
} from "@erp/core/contracts/subsequent-events";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SubsequentEventsText } from "./subsequent-events-labels.ts";

type Shown = { result: SubsequentEventsFigures; language: Language; t: SubsequentEventsText };
type Row = Exclude<keyof SubsequentEventsFigures, "status" | "claims">;

/** The five rows D, T, N, R, U, in the result's order; each shows even when zero. */
const rows = [
  "lossAdjustment",
  "taxExpenseReduction",
  "netProfitReduction",
  "surplusReserveReduction",
  "retainedEarningsReduction",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num sev-emphasis" : "num");

/** The two-column effect table; every amount stays on one line (rule 28). */
function EffectTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid sev-table" aria-label={t("sev.effect")}>
        <thead>
          <tr>
            <th scope="col">{t("sev.item")}</th>
            <th scope="col" className="num">
              {t("sev.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="sev-sign-note">
              {t("sev.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`sev.row.${row}`)}</th>
              <td className={amountClass(result[row])}>{decimalText(result[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-66 (D1261): the effect table, the claim sentences — the classification, then the loss
 * change for an adjusting event — then the fixed teaching paragraph and scope note. The sentences
 * are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function SubsequentEventsResult(shown: Shown) {
  const { result, language, t } = shown;
  const figures = subsequentEventsClaimFigures(result, (value) => decimalText(value, language));
  const sentences = subsequentEventsClaimText(language, result.claims, figures);
  return (
    <div className="sev-results-body">
      <h4>{t("sev.effect")}</h4>
      <EffectTable {...shown} />
      {sentences.map((sentence) => (
        <p key={sentence} className="sev-claim">
          {sentence}
        </p>
      ))}
      <p className="sev-note">
        {subsequentEventsTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="sev-note sev-scope">{t("sev.assume.scope")}</p>
    </div>
  );
}
