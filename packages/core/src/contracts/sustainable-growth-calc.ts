import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type SustainableGrowthClaims,
  sustainableGrowthClaims,
} from "./sustainable-growth-claims.ts";
import type { SustainableGrowthUnits } from "./sustainable-growth-fields.ts";

// FAMA-80 (D1316 ④): MA-36's exact layer, the sustainable growth rate on closing equity. The
// inputs are hundredths (percentages in 10^-4, the multiples in 10^-2), all BigInt: R = PM × AT ×
// EM is return on equity in 10^-8 and N = R × b in 10^-12, beyond Number.MAX_SAFE_INTEGER. Every
// figure is an exact quotient, rounded once, only when shown, half away from zero (roundedUnits),
// to two places of a percent.

export type SustainableGrowthRuleCode = "retained_roe_not_below_one";
/** The whole-set rule is broken: its issue, without a field. */
export interface SustainableGrowthInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: SustainableGrowthRuleCode;
  }[];
}

/** The result table's rows in order, as percentages to two places without "%". */
export const sustainableGrowthRows = [
  "returnOnEquity",
  "sustainableGrowth",
  "requiredRetention",
] as const;
export type SustainableGrowthRow = (typeof sustainableGrowthRows)[number];

/** Every shown figure as a decimal string, and the claims. */
export type SustainableGrowthFigures = { readonly status: "calculated" } & Readonly<
  Record<SustainableGrowthRow, string>
> & { readonly claims: SustainableGrowthClaims };

const ONE_IN_RATES = 10_000n;
const ONE_IN_RETAINED = 1_000_000_000_000n;

/** R in 10^-8 and N in 10^-12. */
function products(units: SustainableGrowthUnits) {
  const returnOnEquity = units.profitMargin * units.assetTurnover * units.equityMultiplier;
  return { returnOnEquity, retainedReturn: returnOnEquity * units.retentionRatio };
}

/** ROE × b at or above 100% leaves 1 − ROE × b not positive: the formula does not apply. */
export function sustainableGrowthRuleCodes(
  units: SustainableGrowthUnits,
): SustainableGrowthRuleCode[] {
  return products(units).retainedReturn >= ONE_IN_RETAINED ? ["retained_roe_not_below_one"] : [];
}

const percent = (numerator: bigint, denominator: bigint) =>
  fixed(roundedUnits(numerator, denominator), 2);

/** MA-36's shown figures and claim from a valid input that keeps the whole-set rule. */
export function sustainableGrowthFigures(units: SustainableGrowthUnits): SustainableGrowthFigures {
  const { returnOnEquity: R, retainedReturn: N } = products(units);
  const gp = units.plannedGrowth;
  return {
    status: "calculated",
    returnOnEquity: percent(R, ONE_IN_RATES),
    sustainableGrowth: percent(N * ONE_IN_RATES, ONE_IN_RETAINED - N),
    requiredRetention: percent(gp * ONE_IN_RETAINED, (ONE_IN_RATES + gp) * R),
    claims: sustainableGrowthClaims({ returnOnEquity: R, retainedReturn: N, plannedGrowth: gp }),
  };
}
