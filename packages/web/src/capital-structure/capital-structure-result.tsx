import {
  type CapitalStructureRuleCode,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureTiedPlans,
} from "@erp/core/contracts/capital-structure";
import { decimalText } from "../management/page-text.ts";
import type { CapitalStructureText } from "./capital-structure-labels.ts";
import { CapitalStructureTables, type Shown } from "./capital-structure-tables.tsx";

/** The seven teaching simplifications, shown under the rounding footnote. */
const simplifications = [
  "ebit",
  "debt",
  "equityCost",
  "value",
  "weights",
  "journal",
  "exact",
] as const;

/**
 * FAMA-99 (D1365): the after-tax EBIT and the three tables, then the best and leverage claims,
 * the rounding footnote (always shown) and the seven teaching simplifications. The sentences are
 * the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31); their figures are
 * grouped as the tables show them.
 */
export function CapitalStructureResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = capitalStructureClaimFigures(result, input, (value) =>
    decimalText(value, language),
  );
  const tied = result.claims.best === "tie" ? capitalStructureTiedPlans(input) : [];
  return (
    <div className="csd-results-body">
      <CapitalStructureTables {...shown} />
      {capitalStructureClaimText(language, result.claims, figures, tied).map((sentence) => (
        <p key={sentence} className="csd-claim">
          {sentence}
        </p>
      ))}
      <p className="csd-note">{t("csd.rounding")}</p>
      <div className="csd-note">
        <p>{t("csd.simplified")}</p>
        <ol className="csd-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`csd.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1365: the broken whole-set rule, shown instead of the after-tax EBIT and the tables. */
export function CapitalStructureRules({
  rules,
  t,
}: {
  rules: readonly CapitalStructureRuleCode[];
  t: CapitalStructureText;
}) {
  return (
    <ul className="csd-rules">
      {rules.map((code) => (
        <li key={code}>{t(`csd.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
