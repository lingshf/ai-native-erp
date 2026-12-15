// FAMA-61 (D1233): the server side of MA-26 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `optimalCashBalanceClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/optimal-cash-balance.ts) and the demo answer (infra
// demo-ai-optimal-cash-balance.ts) only read it, with the words of
// optimal-cash-balance-claim-text.ts.
import {
  type OptimalCashBalanceClaims,
  type OptimalCashBalanceColumn,
  type OptimalCashBalanceFigures,
  optimalCashBalanceItems,
} from "@erp/core/contracts/optimal-cash-balance";

export {
  type OptimalCashBalanceClaims,
  type OptimalCashBalanceColumn,
  type OptimalCashBalanceFigures,
  type OptimalCashBalanceInput,
  type OptimalCashBalanceResult,
  calculateOptimalCashBalance,
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalanceClaimValues,
  optimalCashBalanceFieldIssues,
  optimalCashBalanceItems,
  optimalCashBalancePrinciple,
} from "@erp/core/contracts/optimal-cash-balance";
export { optimalCashBalanceInputSchema } from "@erp/core/contracts/optimal-cash-balance-schema";

/** The whitelist (D1233): exactly four keys, each column exactly five; no status. */
export interface OptimalCashBalanceContextResult {
  readonly optimal: OptimalCashBalanceColumn;
  readonly current: OptimalCashBalanceColumn;
  readonly delta: string;
  readonly claims: OptimalCashBalanceClaims;
}

const columnOf = (column: OptimalCashBalanceColumn) =>
  Object.fromEntries(
    optimalCashBalanceItems.map((item) => [item, column[item]]),
  ) as OptimalCashBalanceColumn;

/** The figures the model may see, in the whitelist's order. */
export function optimalCashBalanceContextResult(
  figures: OptimalCashBalanceFigures,
): OptimalCashBalanceContextResult {
  return {
    optimal: columnOf(figures.optimal),
    current: columnOf(figures.current),
    delta: figures.delta,
    claims: { position: figures.claims.position },
  };
}
