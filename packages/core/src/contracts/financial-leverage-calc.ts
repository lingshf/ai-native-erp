import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type FinancialLeverageClaims,
  financialLeverageClaims,
} from "./financial-leverage-claims.ts";
import type { FinancialLeverageUnits } from "./financial-leverage-fields.ts";

// FAMA-65 (D1258 ③): MA-27's exact calculation. Amounts are whole cents, the tax rate 0.01
// percent and shares whole, all BigInt. With u′ = 10000 − rate, a plan's EBIT less its interest
// and pre-tax preferred dividends is exactly k / u′ cents, where k is `margin` below; every
// figure is one exact fraction rounded half away from zero once, as it is shown.

export type FinancialLeverageRuleCode = "ebit_not_positive";
/** The whole-set rule is broken: its issue, without a field. */
export interface FinancialLeverageInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: FinancialLeverageRuleCode;
  }[];
}

/** One plan as shown: ratios to two places, EPS to four; leverage null when not applicable. */
export interface FinancialLeveragePlan {
  readonly interest: string;
  readonly shares: string;
  readonly eps: string;
  readonly financialLeverage: string | null;
  readonly totalLeverage: string | null;
}

/** Every shown figure as a decimal string, and the claims. */
export interface FinancialLeverageFigures {
  readonly status: "calculated";
  readonly ebit: string;
  readonly operatingLeverage: string;
  /** The EPS indifference point EBIT*, to the cent. */
  readonly indifferenceEbit: string;
  /** Both plans' EPS at EBIT*, to four places. */
  readonly indifferenceEps: string;
  /** Plan A issues new shares; plan B borrows. */
  readonly equityPlan: FinancialLeveragePlan;
  readonly debtPlan: FinancialLeveragePlan;
  readonly claims: FinancialLeverageClaims;
}

/** EBIT must be positive: the contribution margin above the fixed operating costs. */
export function financialLeverageRuleCodes(units: FinancialLeverageUnits) {
  return units.contributionMargin > units.fixedOperatingCost
    ? []
    : (["ebit_not_positive"] as FinancialLeverageRuleCode[]);
}

const RATE_SCALE = 10_000n;
const ratio = (numerator: bigint, denominator: bigint) =>
  fixed(roundedUnits(numerator * 100n, denominator), 2);

/** One plan's exact figures; `margin` > 0 exactly when its financial leverage is defined. */
function planOf(units: FinancialLeverageUnits, interest: bigint, shares: bigint) {
  const ebit = units.contributionMargin - units.fixedOperatingCost;
  const kept = RATE_SCALE - units.taxRate;
  const margin = (ebit - interest) * kept - RATE_SCALE * units.preferredDividend;
  const defined = margin > 0n;
  const epsUnits = roundedUnits(margin, 100n * shares);
  const shown: FinancialLeveragePlan = {
    interest: fixed(interest, 2),
    shares: String(shares),
    eps: fixed(epsUnits, 4),
    financialLeverage: defined ? ratio(ebit * kept, margin) : null,
    totalLeverage: defined ? ratio(units.contributionMargin * kept, margin) : null,
  };
  return { defined, epsUnits, shown };
}

/** EBIT* = I + PD / u + ΔI × (N + ΔN) / ΔN as one fraction of cents, and EPS* in 0.0001 yuan. */
function indifferenceOf(units: FinancialLeverageUnits) {
  const kept = RATE_SCALE - units.taxRate;
  const charges = units.existingInterest * kept + RATE_SCALE * units.preferredDividend;
  const enlarged = units.newInterest * (units.existingShares + units.newShares) * kept;
  const numerator = charges * units.newShares + enlarged;
  const denominator = kept * units.newShares;
  const eps = roundedUnits(units.newInterest * kept, 100n * units.newShares);
  return { numerator, denominator, cents: roundedUnits(numerator, denominator), eps };
}

const sign = (value: bigint) => (value > 0n ? 1n : value < 0n ? -1n : 0n) as -1n | 0n | 1n;

/** MA-27's figures and claims from a valid input that meets the whole-set rule. */
export function financialLeverageFigures(units: FinancialLeverageUnits): FinancialLeverageFigures {
  const ebit = units.contributionMargin - units.fixedOperatingCost;
  const equity = planOf(units, units.existingInterest, units.existingShares + units.newShares);
  const debt = planOf(units, units.existingInterest + units.newInterest, units.existingShares);
  const point = indifferenceOf(units);
  return {
    status: "calculated",
    ebit: fixed(ebit, 2),
    operatingLeverage: ratio(units.contributionMargin, ebit),
    indifferenceEbit: fixed(point.cents, 2),
    indifferenceEps: fixed(point.eps, 4),
    equityPlan: equity.shown,
    debtPlan: debt.shown,
    claims: financialLeverageClaims({
      ebitAgainstIndifference: sign(ebit * point.denominator - point.numerator),
      equityDefined: equity.defined,
      debtDefined: debt.defined,
      shownEbit: ebit,
      shownIndifferenceEbit: point.cents,
      shownEquityEps: equity.epsUnits,
      shownDebtEps: debt.epsUnits,
    }),
  };
}
