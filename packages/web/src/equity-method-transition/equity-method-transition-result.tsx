import {
  type EquityMethodTransitionFigures,
  type EquityMethodTransitionInput,
  type EquityMethodTransitionRuleCode,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionFieldText,
} from "@erp/core/contracts/equity-method-transition";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  EquityMethodTransitionKey,
  EquityMethodTransitionText,
} from "./equity-method-transition-labels.ts";

type Shown = {
  result: EquityMethodTransitionFigures;
  input: EquityMethodTransitionInput;
  language: Language;
  t: EquityMethodTransitionText;
};

type Row = readonly [label: EquityMethodTransitionKey, value: string];

/** The seven fixed scope notes (口径), in the spec's order, shown under the claims. */
const scopeNotes = [
  "emt.scope.when",
  "emt.scope.disposal",
  "emt.scope.initialCost",
  "emt.scope.retrospective",
  "emt.scope.assumptions",
  "emt.scope.retainedEarnings",
  "emt.scope.left",
] as const satisfies readonly EquityMethodTransitionKey[];

/**
 * The four tables' rows, each an input normalised to the cent or a figure from the core, in the
 * sample tables' order; signed figures keep their sign, which the row's label names.
 */
function tables({ result, input }: Shown) {
  const typed = (field: keyof EquityMethodTransitionInput) =>
    equityMethodTransitionFieldText(input[field]);
  const disposal: readonly Row[] = [
    ["emt.row.disposalProceeds", typed("disposalProceeds")],
    ["emt.row.lessCarryingAmountSold", result.disposedCarryingAmount],
    ["emt.row.disposalGain", result.disposalGain],
  ];
  const initialCost: readonly Row[] = [
    ["emt.row.originalCost", typed("originalCost")],
    ["emt.row.lessCarryingAmountSold", result.disposedCarryingAmount],
    ["emt.row.remainingCost", result.remainingCost],
    ["emt.row.retainedFairShare", result.retainedFairShare],
    ["emt.row.costLessShare", result.costLessShare],
    ["emt.row.costAdjustment", result.costAdjustment],
  ];
  const adjusted: readonly Row[] = [
    ["emt.row.remainingCost", result.remainingCost],
    ["emt.row.addCostAdjustment", result.costAdjustment],
    ["emt.row.addPriorShare", result.priorShare],
    ["emt.row.addCurrentShareToIncome", result.currentShare],
    ["emt.row.addOciShare", result.ociShare],
    ["emt.row.adjustedCarryingAmount", result.adjustedCarryingAmount],
  ];
  const earnings: readonly Row[] = [
    ["emt.row.retainedEarningsAdjustment", result.retainedEarningsAdjustment],
    ["emt.row.surplusReserve", result.surplusReserve],
    ["emt.row.undistributedProfit", result.undistributedProfit],
    ["emt.row.disposalGain", result.disposalGain],
    ["emt.row.addCurrentShare", result.currentShare],
    ["emt.row.investmentIncome", result.investmentIncome],
  ];
  return [
    ["emt.disposal", disposal],
    ["emt.initialCost", initialCost],
    ["emt.adjusted", adjusted],
    ["emt.earnings", earnings],
  ] as const;
}

type TableProps = {
  title: EquityMethodTransitionKey;
  rows: readonly Row[];
  language: Language;
  t: EquityMethodTransitionText;
};

/** One titled table (item, amount); every amount stays on one line (rule 28). */
function AmountTable({ title, rows, language, t }: TableProps) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid emt-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("emt.item")}</th>
              <th scope="col" className="num">
                {t("emt.amount")}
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
 * FAMA-86 (D1331): the disposed portion, the initial cost compared, the adjusted carrying amount
 * and retained earnings with this year's investment income; then the two claims and the seven
 * fixed scope notes. The sentences are the shared wording chosen only by `result.claims`
 * (S63 rules 23, 27, 31).
 */
export function EquityMethodTransitionResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = equityMethodTransitionClaimFigures(
    { ...result, disposalProceeds: equityMethodTransitionFieldText(input.disposalProceeds) },
    (value) => decimalText(value, language),
  );
  return (
    <div className="emt-results-body">
      {tables(shown).map(([title, rows]) => (
        <AmountTable key={title} title={title} rows={rows} language={language} t={t} />
      ))}
      {equityMethodTransitionClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="emt-claim">
          {sentence}
        </p>
      ))}
      <div className="emt-note">
        <p>{t("emt.scope")}</p>
        <ol className="emt-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1331 ③: the broken whole-set rule, shown instead of the result. */
export function EquityMethodTransitionRules({
  rules,
  t,
}: {
  rules: readonly EquityMethodTransitionRuleCode[];
  t: EquityMethodTransitionText;
}) {
  return (
    <ul className="emt-rules">
      {rules.map((code) => (
        <li key={code}>{t(`emt.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
