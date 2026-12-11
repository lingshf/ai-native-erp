import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-48 (D1141 ③): FA-24's exact calculation. Amounts are whole cents and percentages whole
// hundredths of a percent (10,000 is 100%), so every comparison is exact; each figure is rounded
// once, half away from zero, and only the rounded carrying amount feeds the interest and the cap.

export type ProvisionClassification = "recognise" | "disclose" | "none";
/** single → the most likely outcome; population → the expected value; range → the midpoint. */
export type ProvisionBasis = "mostLikely" | "expectedValue" | "midpoint";

export interface ProvisionOutcomeUnits {
  readonly amount: bigint;
  readonly probability: bigint;
}
export type ProvisionEstimateUnits =
  | { readonly mode: "single" | "population"; readonly outcomes: readonly ProvisionOutcomeUnits[] }
  | { readonly mode: "range"; readonly low: bigint; readonly high: bigint };
/** A valid input in cents, hundredths of a percent and whole years. */
export interface ProvisionUnits {
  readonly estimate: ProvisionEstimateUnits;
  readonly likelihood: bigint;
  readonly years: number;
  readonly rate: bigint;
  readonly reimbursement: bigint;
  readonly reimbursementCertainty: bigint;
}

/** Every figure as a two-place decimal string; C, interest and A are 0 unless recognised. */
export interface ProvisionFigures {
  readonly status: "calculated";
  readonly classification: ProvisionClassification;
  readonly basis: ProvisionBasis;
  readonly bestEstimate: string;
  readonly carrying: string;
  readonly firstYearInterest: string;
  readonly reimbursementAsset: string;
}
/** The single outcome mode with two or more outcomes at the highest probability. */
export interface ProvisionTie {
  readonly status: "tie";
}

export const HUNDRED_PERCENT = 10_000n;
const PROBABLE = 5_000n;
const REMOTE = 500n;
/** Above 95% a reimbursement is virtually certain and recognised. */
export const VIRTUALLY_CERTAIN = 9_500n;

const basisOf = {
  single: "mostLikely",
  population: "expectedValue",
  range: "midpoint",
} as const satisfies Record<ProvisionEstimateUnits["mode"], ProvisionBasis>;

/** Above 50% is recognised, above 5% up to 50% disclosed, 5% or less neither. */
export function classification(likelihood: bigint): ProvisionClassification {
  if (likelihood > PROBABLE) return "recognise";
  return likelihood > REMOTE ? "disclose" : "none";
}

/** E in cents, or "tie" when the most likely single outcome is not unique. */
function bestEstimate(estimate: ProvisionEstimateUnits): bigint | "tie" {
  if (estimate.mode === "range") return roundedUnits(estimate.low + estimate.high, 2n);
  const { outcomes } = estimate;
  if (estimate.mode === "population") {
    const weighted = outcomes.reduce((sum, row) => sum + row.amount * row.probability, 0n);
    return roundedUnits(weighted, HUNDRED_PERCENT);
  }
  const top = outcomes.reduce((max, row) => (row.probability > max ? row.probability : max), 0n);
  const mostLikely = outcomes.filter((row) => row.probability === top);
  return mostLikely.length === 1 && mostLikely[0] ? mostLikely[0].amount : "tie";
}

/** E ÷ (1 + r)ⁿ as one exact fraction, rounded once; n = 0 is not discounted. */
export function presentValue(estimate: bigint, years: number, rate: bigint): bigint {
  if (years === 0) return estimate;
  const power = BigInt(years);
  return roundedUnits(estimate * HUNDRED_PERCENT ** power, (HUNDRED_PERCENT + rate) ** power);
}

/** C, the first year's interest and A for a recognised provision of `estimate` cents. */
function recognised(units: ProvisionUnits, estimate: bigint) {
  const carrying = presentValue(estimate, units.years, units.rate);
  const interest = units.years === 0 ? 0n : roundedUnits(carrying * units.rate, HUNDRED_PERCENT);
  const certain = units.reimbursementCertainty > VIRTUALLY_CERTAIN;
  const capped = units.reimbursement < carrying ? units.reimbursement : carrying;
  return { carrying, interest, asset: certain ? capped : 0n };
}

/** FA-24's tier, best estimate, carrying amount, first-year interest and reimbursement asset. */
export function provisionFigures(units: ProvisionUnits): ProvisionFigures | ProvisionTie {
  const estimate = bestEstimate(units.estimate);
  if (estimate === "tie") return { status: "tie" };
  const tier = classification(units.likelihood);
  const measured =
    tier === "recognise" ? recognised(units, estimate) : { carrying: 0n, interest: 0n, asset: 0n };
  return {
    status: "calculated",
    classification: tier,
    basis: basisOf[units.estimate.mode],
    bestEstimate: fixed(estimate, 2),
    carrying: fixed(measured.carrying, 2),
    firstYearInterest: fixed(measured.interest, 2),
    reimbursementAsset: fixed(measured.asset, 2),
  };
}
