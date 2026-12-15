import { type CreditPolicyClaims, creditPolicyClaims } from "./credit-policy-claims.ts";
import type { CreditPolicyPlanUnits, CreditPolicyUnits } from "./credit-policy-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-60 (D1232 ②): MA-25's exact calculation. Amounts are whole cents and rates whole 0.01
// percent, all BigInt: S × D × v × k in those units reaches about 10^24, beyond 2^53. A year is
// 360 days. The contribution, the interest on receivables, the bad debts and the discount cost
// are each rounded once, half away from zero; the collection cost, the pre-tax profit and every
// difference are exact. Both plans go through the one `planResult`. The claim gate is called once.

/** The calculation's rows in the comparison table's order; `result` is the pre-tax profit. */
export const creditPolicyItems = [
  "contribution",
  "interest",
  "badDebts",
  "discountCost",
  "collectionCost",
  "result",
] as const;
export type CreditPolicyItem = (typeof creditPolicyItems)[number];
/** One column of the table as decimal strings in yuan. */
export type CreditPolicyColumn = Readonly<Record<CreditPolicyItem, string>>;

/** Each plan's column, the differences (proposed less current) and the claim. */
export interface CreditPolicyFigures {
  readonly status: "calculated";
  readonly current: CreditPolicyColumn;
  readonly proposed: CreditPolicyColumn;
  readonly delta: CreditPolicyColumn;
  readonly claims: CreditPolicyClaims;
}

type Exact = Readonly<Record<CreditPolicyItem, bigint>>;
interface SharedRates {
  readonly variableCostRate: bigint;
  readonly capitalCostRate: bigint;
}

/** 100% in 0.01 units. */
const WHOLE_PERCENT = 10_000n;
const YEAR_DAYS = 360n;

/** One plan's rows in cents. */
function planResult(
  { variableCostRate: v, capitalCostRate: k }: SharedRates,
  plan: CreditPolicyPlanUnits,
): Exact {
  const { sales, collectionDays, badDebtRate, discountRate, discountShare, collectionCost } = plan;
  const contribution = roundedUnits(sales * (WHOLE_PERCENT - v), WHOLE_PERCENT);
  const interest = roundedUnits(
    sales * collectionDays * v * k,
    YEAR_DAYS * WHOLE_PERCENT * WHOLE_PERCENT,
  );
  const badDebts = roundedUnits(sales * badDebtRate, WHOLE_PERCENT);
  const discountCost = roundedUnits(sales * discountRate * discountShare, WHOLE_PERCENT ** 2n);
  const result = contribution - interest - badDebts - discountCost - collectionCost;
  return { contribution, interest, badDebts, discountCost, collectionCost, result };
}

const mapItems = (each: (item: CreditPolicyItem) => bigint) =>
  Object.fromEntries(creditPolicyItems.map((item) => [item, each(item)])) as Exact;
const yuan = (column: Exact) =>
  Object.fromEntries(
    creditPolicyItems.map((item) => [item, fixed(column[item], 2)]),
  ) as CreditPolicyColumn;

/** MA-25's figures and claim from a valid input. */
export function creditPolicyFigures(units: CreditPolicyUnits): CreditPolicyFigures {
  const current = planResult(units, units.current);
  const proposed = planResult(units, units.proposed);
  const delta = mapItems((item) => proposed[item] - current[item]);
  return {
    status: "calculated",
    current: yuan(current),
    proposed: yuan(proposed),
    delta: yuan(delta),
    claims: creditPolicyClaims({ delta: delta.result }),
  };
}
