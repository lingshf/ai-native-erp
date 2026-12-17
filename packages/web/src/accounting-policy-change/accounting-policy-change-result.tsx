import {
  type AccountingPolicyChangeFigures,
  type AccountingPolicyChangeInput,
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeFieldText,
  accountingPolicyChangeTeaching,
} from "@erp/core/contracts/accounting-policy-change";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { AccountingPolicyChangeText } from "./accounting-policy-change-labels.ts";

type Shown = {
  result: AccountingPolicyChangeFigures;
  input: AccountingPolicyChangeInput;
  language: Language;
  t: AccountingPolicyChangeText;
};
type Row = Exclude<keyof AccountingPolicyChangeFigures, "status" | "claims">;

/** The nine rows T0, N0, T1, N1, C, R, U, T2, N2 in the result's order; each shows when zero. */
const rows = [
  "earlierTaxEffect",
  "priorOpeningAdjustment",
  "priorTaxEffect",
  "priorNetProfitAdjustment",
  "cumulativeEffect",
  "surplusReserveAdjustment",
  "retainedEarningsAdjustment",
  "currentTaxEffect",
  "currentNetProfitEffect",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string | null) =>
  amount?.startsWith("-") ? "num apc-emphasis" : "num";

/** The two-column effect table; "Not computed" stands for a prospective null (D1271 ⑨). */
function EffectTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid apc-table" aria-label={t("apc.effect")}>
        <thead>
          <tr>
            <th scope="col">{t("apc.item")}</th>
            <th scope="col" className="num">
              {t("apc.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="apc-sign-note">
              {t("apc.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const amount = result[row];
            return (
              <tr key={row}>
                <th scope="row">{t(`apc.row.${row}`)}</th>
                <td className={amountClass(amount)}>
                  {amount === null ? t("apc.notComputed") : decimalText(amount, language)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-69 (D1271): the effect table, the claim sentences — the method, the cumulative effect,
 * then this year's effect — then the fixed teaching paragraph and scope note. The sentences are
 * the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function AccountingPolicyChangeResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const currentDifference = accountingPolicyChangeFieldText(
    "currentDifference",
    input.currentDifference,
  );
  const figures = accountingPolicyChangeClaimFigures({ ...result, currentDifference }, (value) =>
    decimalText(value, language),
  );
  const sentences = accountingPolicyChangeClaimText(language, result.claims, figures);
  return (
    <div className="apc-results-body">
      <h4>{t("apc.effect")}</h4>
      <EffectTable {...shown} />
      {sentences.map((sentence) => (
        <p key={sentence} className="apc-claim">
          {sentence}
        </p>
      ))}
      <p className="apc-note">
        {accountingPolicyChangeTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="apc-note apc-scope">{t("apc.assume.scope")}</p>
    </div>
  );
}
