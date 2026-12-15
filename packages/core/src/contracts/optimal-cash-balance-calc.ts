import { integerSquareRoot } from "./economic-order-quantity-calc.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type OptimalCashBalanceClaims,
  optimalCashBalanceClaims,
} from "./optimal-cash-balance-claims.ts";

// FAMA-61 (D1233 ③): MA-26's exact calculation. Amounts are whole cents and the rate whole 0.01
// percent, all BigInt: T × F / C reaches about 10^23 cents, beyond 2^53. C* = √(2TF/K) is rounded
// once, half up, to the cent with the economic order quantity's square root: ⌊√(100X)⌋ tenths of
// a cent, plus 5, over 10. Both columns go through the one `costsAt`: the opportunity cost C/2 × K
// and the transaction cost T/C × F are each rounded once; the total is their exact sum rounded
// once, so it may differ from the two shown parts' sum by 0.01. The claim gate is called once.

/** The cost table's rows in order. */
export const optimalCashBalanceItems = [
  "balance",
  "opportunityCost",
  "transactionCost",
  "totalCost",
  "conversions",
] as const;
export type OptimalCashBalanceItem = (typeof optimalCashBalanceItems)[number];
/** One column as decimal strings: yuan, and conversions a year to two places. */
export type OptimalCashBalanceColumn = Readonly<Record<OptimalCashBalanceItem, string>>;

/** T, F and C0 in cents; K in 0.01 percent (6% is 600). */
export interface OptimalCashBalanceUnits {
  readonly cashRequirement: bigint;
  readonly conversionCost: bigint;
  readonly opportunityRate: bigint;
  readonly currentBalance: bigint;
}

/** The optimal and the current column, Δ (current total less optimal total) and the claim. */
export interface OptimalCashBalanceFigures {
  readonly status: "calculated";
  readonly optimal: OptimalCashBalanceColumn;
  readonly current: OptimalCashBalanceColumn;
  readonly delta: string;
  readonly claims: OptimalCashBalanceClaims;
}

/** Half of 100% in 0.01 units: C/2 × K = C × k / 20,000. */
const TWICE_WHOLE_PERCENT = 20_000n;

/** C* in cents: X = 2TF/K in cents², so 100X is in tenths of a cent squared. */
function optimalBalance({
  cashRequirement,
  conversionCost,
  opportunityRate,
}: OptimalCashBalanceUnits) {
  const tenths = integerSquareRoot(
    (2n * cashRequirement * conversionCost * 1_000_000n) / opportunityRate,
  );
  return (tenths + 5n) / 10n;
}

/** One balance's costs in cents; each part rounded apiece, the total rounded once. */
function costsAt(units: OptimalCashBalanceUnits, balance: bigint) {
  const { cashRequirement, conversionCost, opportunityRate } = units;
  const conversionCosts = cashRequirement * conversionCost;
  const holding = balance * opportunityRate;
  return {
    balance,
    opportunityCost: roundedUnits(holding, TWICE_WHOLE_PERCENT),
    transactionCost: roundedUnits(conversionCosts, balance),
    totalCost: roundedUnits(
      balance * holding + TWICE_WHOLE_PERCENT * conversionCosts,
      TWICE_WHOLE_PERCENT * balance,
    ),
    conversions: roundedUnits(cashRequirement * 100n, balance),
  };
}

const column = (costs: ReturnType<typeof costsAt>): OptimalCashBalanceColumn =>
  Object.fromEntries(
    optimalCashBalanceItems.map((item) => [item, fixed(costs[item], 2)]),
  ) as OptimalCashBalanceColumn;

/** MA-26's figures and claim from a valid input. */
export function optimalCashBalanceFigures(
  units: OptimalCashBalanceUnits,
): OptimalCashBalanceFigures {
  const optimum = optimalBalance(units);
  const optimal = costsAt(units, optimum);
  const current = costsAt(units, units.currentBalance);
  return {
    status: "calculated",
    optimal: column(optimal),
    current: column(current),
    delta: fixed(current.totalCost - optimal.totalCost, 2),
    claims: optimalCashBalanceClaims({ current: units.currentBalance, optimum }),
  };
}
