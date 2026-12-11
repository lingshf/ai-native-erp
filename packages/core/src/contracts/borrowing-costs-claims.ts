// FAMA-50 (D1149 ③, S62 rules 23, 27 and 31): the one place FA-25's claims are decided. The
// calculation (borrowing-costs-calc.ts) calls it once with its exact facts and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read that field.
// Every claim is decided from unrounded facts: two results that show the same figures can differ
// here (cases 2e, 2e′ and 2e″; 12′). A value that does not hold is never folded into `false`.

/** An exact non-negative ratio of whole numbers; the denominator is positive. */
export interface ExactRatio {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/**
 * The calculation's exact facts, in cents and hundredths of a percent. They never leave the
 * calculation: no result, context or answer carries them.
 */
export interface BorrowingCostsExact {
  /** The interruption entered, or null; its length in months and whether it is abnormal. */
  readonly interruption: { readonly months: number; readonly abnormal: boolean } | null;
  /** k: the months of the year that are capitalised. */
  readonly capitalisedMonths: number;
  readonly specificPrincipal: bigint;
  readonly specificRate: bigint;
  readonly idleYield: bigint;
  /** Σ over capitalised months of max(0, Ps − cumulative expenditure). */
  readonly idleFunds: bigint;
  /** Σ over capitalised months of max(0, cumulative expenditure − Ps). */
  readonly excessFunds: bigint;
  readonly generalRows: number;
  /** Ig*: the general borrowings' interest for the year, unrounded. */
  readonly generalInterest: ExactRatio;
  /** A: the weighted excess times the capitalisation rate, unrounded. */
  readonly generalAllowance: ExactRatio;
}

/** Each claim's values, in the order the first that holds is taken. */
export const borrowingCostsClaimValues = {
  suspension: ["noneEntered", "normal", "notLongEnough", "suspended"],
  period: ["some", "none"],
  specific: ["present", "absent"],
  idle: ["notApplicable", "noCapitalisedMonths", "noYield", "noIdleFunds", "positive"],
  specificAllocation: ["notApplicable", "noInterest", "noCapitalisedMonths", "all", "partly"],
  general: [
    "noCapitalisedMonths",
    "noExcess",
    "noGeneralBorrowing",
    "noInterest",
    "belowCap",
    "atCap",
    "capped",
  ],
} as const;
type Values = typeof borrowingCostsClaimValues;

/** What may be said about one result: six enum values and no number. */
export type BorrowingCostsClaims = { readonly [Key in keyof Values]: Values[Key][number] };

/** More than three months of an abnormal interruption suspend capitalisation (CAS 17 ¶11). */
export const SUSPENSION_MONTHS = 3;
const YEAR_MONTHS = 12;

function suspensionClaim({
  interruption,
}: BorrowingCostsExact): BorrowingCostsClaims["suspension"] {
  if (!interruption) return "noneEntered";
  if (!interruption.abnormal) return "normal";
  return interruption.months > SUSPENSION_MONTHS ? "suspended" : "notLongEnough";
}

function idleClaim(exact: BorrowingCostsExact): BorrowingCostsClaims["idle"] {
  if (exact.specificPrincipal === 0n) return "notApplicable";
  if (exact.capitalisedMonths === 0) return "noCapitalisedMonths";
  if (exact.idleYield === 0n) return "noYield";
  return exact.idleFunds === 0n ? "noIdleFunds" : "positive";
}

function allocationClaim(exact: BorrowingCostsExact): BorrowingCostsClaims["specificAllocation"] {
  if (exact.specificPrincipal === 0n) return "notApplicable";
  if (exact.specificRate === 0n) return "noInterest";
  if (exact.capitalisedMonths === 0) return "noCapitalisedMonths";
  return exact.capitalisedMonths === YEAR_MONTHS ? "all" : "partly";
}

/** A against Ig* by cross-multiplication: never by the rounded figures. */
function capComparison({ generalAllowance: a, generalInterest: cap }: BorrowingCostsExact) {
  const left = a.numerator * cap.denominator;
  const right = cap.numerator * a.denominator;
  if (left < right) return "belowCap";
  return left === right ? "atCap" : "capped";
}

function generalClaim(exact: BorrowingCostsExact): BorrowingCostsClaims["general"] {
  if (exact.capitalisedMonths === 0) return "noCapitalisedMonths";
  if (exact.excessFunds === 0n) return "noExcess";
  if (exact.generalRows === 0) return "noGeneralBorrowing";
  if (exact.generalInterest.numerator === 0n) return "noInterest";
  return capComparison(exact);
}

/** S62 rule 27: FA-25's only claim gate, called once by the calculation. */
export function borrowingCostsClaims(exact: BorrowingCostsExact): BorrowingCostsClaims {
  return {
    suspension: suspensionClaim(exact),
    period: exact.capitalisedMonths > 0 ? "some" : "none",
    specific: exact.specificPrincipal > 0n ? "present" : "absent",
    idle: idleClaim(exact),
    specificAllocation: allocationClaim(exact),
    general: generalClaim(exact),
  };
}
