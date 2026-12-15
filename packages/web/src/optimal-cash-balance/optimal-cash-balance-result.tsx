import {
  type OptimalCashBalanceFigures,
  type OptimalCashBalanceItem,
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalanceItems,
  optimalCashBalancePrinciple,
} from "@erp/core/contracts/optimal-cash-balance";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  OptimalCashBalanceKey,
  OptimalCashBalanceText,
} from "./optimal-cash-balance-labels.ts";

type Shown = { result: OptimalCashBalanceFigures; language: Language; t: OptimalCashBalanceText };
type Group = (value: string) => string;

const itemLabel = {
  balance: "ocb.balanceRow",
  opportunityCost: "ocb.opportunityCostRow",
  transactionCost: "ocb.transactionCostRow",
  totalCost: "ocb.totalCostRow",
  conversions: "ocb.conversionsRow",
} as const satisfies Record<OptimalCashBalanceItem, OptimalCashBalanceKey>;

const columns = [
  ["ocb.optimal", "optimal"],
  ["ocb.current", "current"],
] as const satisfies readonly (readonly [OptimalCashBalanceKey, "optimal" | "current"])[];

/** "现金持有成本": the five rows, at C* and at the current balance. */
function CostTable({ result, t, group }: Pick<Shown, "result" | "t"> & { group: Group }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid ocb-table">
        <caption>{t("ocb.costs")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("ocb.item")}</th>
            {columns.map(([label]) => (
              <th key={label} scope="col" className="num">
                {t(label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {optimalCashBalanceItems.map((item) => (
            <tr key={item} className={item === "totalCost" ? "ocb-total" : undefined}>
              <th scope="row">{t(itemLabel[item])}</th>
              {columns.map(([label, key]) => (
                <td key={label} className="num">
                  {group(result[key][item])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-61 (D1233): the formula line, the cost table, then the position and Δ, the rounding note,
 * the fixed assumptions and the principle. The claim is the shared wording chosen only by
 * `result.claims` (S62 rules 23, 27, 31); the page never decides it. No position is a warning;
 * only a negative Δ, whose "−" says so in words too, is emphasised.
 */
export function OptimalCashBalanceResult({ result, language, t }: Shown) {
  const group: Group = (value) => decimalText(value, language);
  const figures = optimalCashBalanceClaimFigures(result, group);
  const claim = optimalCashBalanceClaimText(language, result.claims, figures);
  const claimClass = result.delta.startsWith("-") ? "ocb-note ocb-emphasis" : "ocb-note";
  return (
    <div className="ocb-results-body">
      <p className="ocb-formula">{t("ocb.formula", { value: group(result.optimal.balance) })}</p>
      <CostTable result={result} t={t} group={group} />
      <p className={claimClass}>{claim}</p>
      <p className="ocb-note">{t("ocb.rounding")}</p>
      <ul className="ocb-note ocb-assumptions">
        <li>{t("ocb.assume.even")}</li>
        <li>{t("ocb.assume.fixed")}</li>
        <li>{t("ocb.assume.scope")}</li>
      </ul>
      <p className="ocb-note">{optimalCashBalancePrinciple(language)}</p>
    </div>
  );
}
