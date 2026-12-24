import {
  type GradualSupplyRuleCode,
  gradualSupplyClaimText,
} from "@erp/core/contracts/gradual-supply";
import type { GradualSupplyText } from "./gradual-supply-labels.ts";
import { GradualSupplyTable, type Shown } from "./gradual-supply-tables.tsx";

/** The seven teaching simplifications, shown under the rounding footnote. */
const simplifications = ["supply", "carrying", "lot", "stock", "cost", "demand", "exact"] as const;

/**
 * FAMA-95 (D1353): the make-or-buy table, then the cheaper and tradeOff claims, the rounding
 * footnote (always shown) and the seven teaching simplifications. The sentences are the shared
 * wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function GradualSupplyResult(shown: Shown) {
  const { result, language, t } = shown;
  return (
    <div className="gs-results-body">
      <GradualSupplyTable {...shown} />
      {gradualSupplyClaimText(language, result.claims).map((sentence) => (
        <p key={sentence} className="gs-claim">
          {sentence}
        </p>
      ))}
      <p className="gs-note">{t("gs.rounding")}</p>
      <div className="gs-note">
        <p>{t("gs.simplified")}</p>
        <ol className="gs-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`gs.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1353: the broken whole-set rule, shown instead of the table. */
export function GradualSupplyRules({
  rules,
  t,
}: {
  rules: readonly GradualSupplyRuleCode[];
  t: GradualSupplyText;
}) {
  return (
    <ul className="gs-rules">
      {rules.map((code) => (
        <li key={code}>{t(`gs.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
