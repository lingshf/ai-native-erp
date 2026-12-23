import {
  type DefinedBenefitPlanFigures,
  type DefinedBenefitPlanInput,
  type DefinedBenefitPlanRuleCode,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanFieldText,
} from "@erp/core/contracts/defined-benefit-plan";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  DefinedBenefitPlanKey,
  DefinedBenefitPlanText,
} from "./defined-benefit-plan-labels.ts";

type Shown = {
  result: DefinedBenefitPlanFigures;
  input: DefinedBenefitPlanInput;
  language: Language;
  t: DefinedBenefitPlanText;
};

type Row = readonly [label: DefinedBenefitPlanKey, value: string];

/** The six fixed scope notes (口径), in the spec's order, shown under the claim. */
const scopeNotes = [
  "dbp.scope.period",
  "dbp.scope.netLiability",
  "dbp.scope.interest",
  "dbp.scope.split",
  "dbp.scope.flows",
  "dbp.scope.left",
] as const satisfies readonly DefinedBenefitPlanKey[];

/**
 * The three tables' rows, each an input normalised to the cent or a figure from the core; signed
 * figures keep their sign, which the row's label names (gain negative, shortfall negative).
 */
function tables({ result, input }: Shown) {
  const typed = (field: keyof DefinedBenefitPlanInput) => definedBenefitPlanFieldText(input[field]);
  const obligation: readonly Row[] = [
    ["dbp.row.openingObligation", typed("openingObligation")],
    ["dbp.row.addCurrentServiceCost", typed("currentServiceCost")],
    ["dbp.row.interestCost", result.interestCost],
    ["dbp.row.benefitsPaid", typed("benefitsPaid")],
    ["dbp.row.expectedClosing", result.expectedObligation],
    ["dbp.row.closingObligation", typed("closingObligation")],
    ["dbp.row.actuarialLoss", result.actuarialLoss],
  ];
  const assets: readonly Row[] = [
    ["dbp.row.openingAssets", typed("openingAssets")],
    ["dbp.row.interestIncome", result.interestIncome],
    ["dbp.row.addContributions", typed("contributions")],
    ["dbp.row.benefitsPaid", typed("benefitsPaid")],
    ["dbp.row.expectedClosing", result.expectedAssets],
    ["dbp.row.closingAssets", typed("closingAssets")],
    ["dbp.row.returnExcludingInterest", result.returnExcludingInterest],
  ];
  const netLiability: readonly Row[] = [
    ["dbp.row.openingNetLiability", result.openingNetLiability],
    ["dbp.row.currentServiceCost", typed("currentServiceCost")],
    ["dbp.row.netInterest", result.netInterest],
    ["dbp.row.profitOrLoss", result.profitOrLoss],
    ["dbp.row.otherComprehensiveIncome", result.otherComprehensiveIncome],
    ["dbp.row.contributions", typed("contributions")],
    ["dbp.row.closingNetLiability", result.closingNetLiability],
  ];
  return [
    ["dbp.obligation", obligation],
    ["dbp.assets", assets],
    ["dbp.netLiability", netLiability],
  ] as const;
}

type TableProps = {
  title: DefinedBenefitPlanKey;
  rows: readonly Row[];
  language: Language;
  t: DefinedBenefitPlanText;
};

/** One titled table (item, amount); every amount stays on one line (rule 28). */
function AmountTable({ title, rows, language, t }: TableProps) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid dbp-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("dbp.item")}</th>
              <th scope="col" className="num">
                {t("dbp.amount")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{t(label)}</th>
                <td className="num">{decimalText(value, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * FAMA-84 (D1326): the obligation, the plan assets and the net liability, the remeasurement claim
 * and the six fixed scope notes. The sentence is the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31).
 */
export function DefinedBenefitPlanResult(shown: Shown) {
  const { result, language, t } = shown;
  const figures = definedBenefitPlanClaimFigures(result, (value) => decimalText(value, language));
  return (
    <div className="dbp-results-body">
      {tables(shown).map(([title, rows]) => (
        <AmountTable key={title} title={title} rows={rows} language={language} t={t} />
      ))}
      <p className="dbp-claim">{definedBenefitPlanClaimText(language, result.claims, figures)}</p>
      <div className="dbp-note">
        <p>{t("dbp.scope")}</p>
        <ol className="dbp-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1326: the broken whole-set rule, shown instead of the result. */
export function DefinedBenefitPlanRules({
  rules,
  t,
}: {
  rules: readonly DefinedBenefitPlanRuleCode[];
  t: DefinedBenefitPlanText;
}) {
  return (
    <ul className="dbp-rules">
      {rules.map((code) => (
        <li key={code}>{t(`dbp.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
