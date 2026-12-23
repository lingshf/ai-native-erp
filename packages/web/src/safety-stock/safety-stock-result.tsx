import {
  type SafetyStockInput,
  type SafetyStockRuleCode,
  safetyStockClaimFigures,
  safetyStockClaimText,
} from "@erp/core/contracts/safety-stock";
import { decimalText } from "../management/page-text.ts";
import type { SafetyStockText } from "./safety-stock-labels.ts";
import {
  lowestOptionRows,
  optionHead,
  optionRows,
  type Shown,
  Table,
} from "./safety-stock-tables.tsx";

/** The seven teaching simplifications, shown under the rounding footnote. */
const simplifications = [
  "reorderPoint",
  "levels",
  "candidates",
  "costs",
  "lowest",
  "ordersKnown",
  "exact",
] as const;

/**
 * FAMA-93 (D1348): the options and lowest-cost tables, then the safetyStock and stockout claims,
 * the tie footnote (on a tie only), the rounding footnote and the seven teaching simplifications.
 * The sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function SafetyStockResult(shown: Shown & { input: SafetyStockInput }) {
  const { result, input, language, t } = shown;
  const figures = safetyStockClaimFigures(result, input, (value) => decimalText(value, language));
  return (
    <div className="ss-results-body">
      <Table
        title={t("ss.optionsTable")}
        head={optionHead(t)}
        rows={optionRows(shown)}
        className="ss-options"
      />
      <Table
        title={t("ss.lowestTable")}
        head={[t("ss.item"), t("ss.value")]}
        rows={lowestOptionRows(shown)}
        className="ss-lowest"
      />
      {safetyStockClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="ss-claim">
          {sentence}
        </p>
      ))}
      {result.tie && <p className="ss-note">{t("ss.tie")}</p>}
      <p className="ss-note">{t("ss.rounding")}</p>
      <div className="ss-note">
        <p>{t("ss.simplified")}</p>
        <ol className="ss-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`ss.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1348: the broken whole-set rule, shown instead of the two tables. */
export function SafetyStockRules({
  rules,
  t,
}: {
  rules: readonly SafetyStockRuleCode[];
  t: SafetyStockText;
}) {
  return (
    <ul className="ss-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ss.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
