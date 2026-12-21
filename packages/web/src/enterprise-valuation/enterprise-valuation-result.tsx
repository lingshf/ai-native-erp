import {
  type EnterpriseValuationFigures,
  type EnterpriseValuationInput,
  type EnterpriseValuationRuleCode,
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationFieldText,
  enterpriseValuationTeaching,
} from "@erp/core/contracts/enterprise-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { EnterpriseValuationText } from "./enterprise-valuation-labels.ts";

type Shown = { result: EnterpriseValuationFigures; language: Language; t: EnterpriseValuationText };
type Row = Exclude<keyof EnterpriseValuationFigures, "status" | "claims"> | "netDebt";

/** The nine rows PV1 … Q in the task book's order; ND is the input. Each shows even when zero. */
const rows = [
  "presentValue1",
  "presentValue2",
  "presentValue3",
  "forecastPresentValue",
  "terminalValue",
  "terminalPresentValue",
  "entityValue",
  "netDebt",
  "equityValue",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num ev-emphasis" : "num");

/** The valuation table; every amount stays on one line (rule 28). */
function ValuationTable({
  amounts,
  language,
  t,
}: Omit<Shown, "result"> & { amounts: Record<Row, string> }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid ev-table" aria-label={t("ev.valuationTable")}>
        <thead>
          <tr>
            <th scope="col">{t("ev.item")}</th>
            <th scope="col" className="num">
              {t("ev.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="ev-sign-note">
              {t("ev.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`ev.row.${row}`)}</th>
              <td className={amountClass(amounts[row])}>{decimalText(amounts[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-73 (D1299): the valuation table, the claim sentences — the terminal value's share, then
 * the equity's sign — then the fixed teaching paragraph and the exact-terminal-value note. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function EnterpriseValuationResult({
  input,
  ...shown
}: Shown & { input: EnterpriseValuationInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const netDebt = enterpriseValuationFieldText(input.netDebt);
  const sentences = enterpriseValuationClaimText(
    language,
    result.claims,
    enterpriseValuationClaimFigures(result, netDebt, format),
  );
  return (
    <div className="ev-results-body">
      <h4>{t("ev.valuationTable")}</h4>
      <ValuationTable amounts={{ ...result, netDebt }} language={language} t={t} />
      {sentences.map((sentence) => (
        <p key={sentence} className="ev-claim">
          {sentence}
        </p>
      ))}
      <p className="ev-note">
        {enterpriseValuationTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="ev-note ev-exact">{t("ev.exact")}</p>
    </div>
  );
}

/** D1299: the broken whole-set rule, shown instead of the result. */
export function EnterpriseValuationRules({
  rules,
  t,
}: {
  rules: readonly EnterpriseValuationRuleCode[];
  t: EnterpriseValuationText;
}) {
  return (
    <ul className="ev-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ev.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
