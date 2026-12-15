import {
  type CreditPolicyColumn,
  type CreditPolicyFigures,
  type CreditPolicyItem,
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyItems,
  creditPolicyPrinciple,
} from "@erp/core/contracts/credit-policy";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CreditPolicyKey, CreditPolicyText } from "./credit-policy-labels.ts";

type Shown = { result: CreditPolicyFigures; language: Language; t: CreditPolicyText };
type Group = (value: string) => string;

const itemLabel = {
  contribution: "cp.contributionRow",
  interest: "cp.interestRow",
  badDebts: "cp.badDebtsRow",
  discountCost: "cp.discountCostRow",
  collectionCost: "cp.collectionCostRow",
  result: "cp.resultRow",
} as const satisfies Record<CreditPolicyItem, CreditPolicyKey>;

const columns = [
  ["cp.current", "current"],
  ["cp.proposed", "proposed"],
  ["cp.delta", "delta"],
] as const satisfies readonly (readonly [CreditPolicyKey, "current" | "proposed" | "delta"])[];

/** A figure; a negative pre-tax profit or Δ is emphasised, its "−" saying so in words too. */
function FigureCell({
  item,
  column,
  group,
}: {
  item: CreditPolicyItem;
  column: CreditPolicyColumn;
  group: Group;
}) {
  const value = column[item];
  const emphasis = item === "result" && value.startsWith("-");
  return <td className={emphasis ? "num cp-emphasis" : "num"}>{group(value)}</td>;
}

/** "方案比较": the calculation's six rows, each plan's column and the difference. */
function ComparisonTable({ result, t, group }: Pick<Shown, "result" | "t"> & { group: Group }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid cp-table">
        <caption>{t("cp.comparison")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("cp.item")}</th>
            {columns.map(([label]) => (
              <th key={label} scope="col" className="num">
                {t(label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {creditPolicyItems.map((item) => (
            <tr key={item} className={item === "result" ? "cp-total" : undefined}>
              <th scope="row">{t(itemLabel[item])}</th>
              {columns.map(([label, key]) => (
                <FigureCell key={label} item={item} column={result[key]} group={group} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-60 (D1232): the comparison table, then the decision claim, the fixed notes and the
 * principle. The claim is the shared wording chosen only by `result.claims` (S62 rules 23, 27,
 * 31); the page never decides it itself. `keep` is emphasised, with its own words.
 */
export function CreditPolicyResult({ result, language, t }: Shown) {
  const group: Group = (value) => decimalText(value, language);
  const claim = creditPolicyClaimText(
    language,
    result.claims,
    creditPolicyClaimFigures(result, group),
  );
  const claimClass = result.claims.decision === "keep" ? "cp-note cp-emphasis" : "cp-note";
  return (
    <div className="cp-results-body">
      <ComparisonTable result={result} t={t} group={group} />
      <p className={claimClass}>{claim}</p>
      <ul className="cp-note cp-assumptions">
        <li>{t("cp.assume.year")}</li>
        <li>{t("cp.assume.interest")}</li>
        <li>{t("cp.assume.scope")}</li>
      </ul>
      <p className="cp-note">{creditPolicyPrinciple(language)}</p>
    </div>
  );
}
