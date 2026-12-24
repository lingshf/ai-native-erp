import {
  type UnequalLifeProjectsInput,
  type UnequalLifeProjectsRuleCode,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
} from "@erp/core/contracts/unequal-life-projects";
import { decimalText } from "../management/page-text.ts";
import type { UnequalLifeProjectsText } from "./unequal-life-projects-labels.ts";
import { type Shown, UnequalLifeProjectsTable } from "./unequal-life-projects-tables.tsx";

/** The seven teaching simplifications, shown under the rounding footnote. */
const simplifications = [
  "exclusive",
  "cashFlow",
  "rate",
  "commonLife",
  "reject",
  "journal",
  "exact",
] as const;

/**
 * FAMA-97 (D1362): the common period and the table, then the choice and naive claims, the
 * rounding footnote (always shown) and the seven teaching simplifications. The sentences are the
 * shared wording chosen only by `result.claims` (S63 rules 23, 27, 31); their figures are grouped
 * as the table shows them.
 */
export function UnequalLifeProjectsResult(shown: Shown & { input: UnequalLifeProjectsInput }) {
  const { result, input, language, t } = shown;
  const figures = unequalLifeProjectsClaimFigures(result, input, (value) =>
    decimalText(value, language),
  );
  return (
    <div className="ulp-results-body">
      <UnequalLifeProjectsTable {...shown} />
      {unequalLifeProjectsClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="ulp-claim">
          {sentence}
        </p>
      ))}
      <p className="ulp-note">{t("ulp.rounding")}</p>
      <div className="ulp-note">
        <p>{t("ulp.simplified")}</p>
        <ol className="ulp-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`ulp.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1362: the broken whole-set rule, shown instead of the table. */
export function UnequalLifeProjectsRules({
  rules,
  t,
}: {
  rules: readonly UnequalLifeProjectsRuleCode[];
  t: UnequalLifeProjectsText;
}) {
  return (
    <ul className="ulp-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ulp.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
