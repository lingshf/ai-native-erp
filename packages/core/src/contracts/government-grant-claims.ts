// FAMA-52 (D1173 ③, S63 rules 23, 27 and 31): the one place FA-26's claims are decided. The
// calculation (government-grant-calc.ts) calls it once with its exact facts and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read that field.

/**
 * The calculation's exact facts in cents, year by year. They never leave the calculation: no
 * result, context or answer carries them.
 */
export interface GovernmentGrantExact {
  /** (gross depreciation − release) − net depreciation, each year. */
  readonly differences: readonly bigint[];
  /** Gross depreciation − release, each year. */
  readonly grossNets: readonly bigint[];
  /** G = C − R: the grant covers the whole depreciable amount. */
  readonly full: boolean;
}

/** Each enum claim's values; the year counts are plain numbers. */
export const governmentGrantClaimValues = {
  effect: ["sameEveryYear", "roundingOnly"],
  coverage: ["partial", "full"],
  grossNegative: ["none", "rounding"],
} as const;
type Values = typeof governmentGrantClaimValues;

/** What may be said about one result: three enum values and where their years lie. */
export interface GovernmentGrantClaims {
  readonly effect: Values["effect"][number];
  readonly coverage: Values["coverage"][number];
  /** The first year (from 1) whose methods differ, null when none does. */
  readonly firstDifferentYear: number | null;
  readonly differentYears: number;
  readonly grossNegative: Values["grossNegative"][number];
  /** The first year (from 1) whose gross-method net is below zero, null when none is. */
  readonly firstNegativeYear: number | null;
  readonly negativeYears: number;
}

/** The years (from 1) whose value passes `test`: the first and how many. */
function yearsWhere(values: readonly bigint[], test: (value: bigint) => boolean) {
  const years = values.flatMap((value, at) => (test(value) ? [at + 1] : []));
  return { first: years[0] ?? null, count: years.length };
}

/** S63 rule 27: FA-26's only claim gate, called once by the calculation. */
export function governmentGrantClaims(exact: GovernmentGrantExact): GovernmentGrantClaims {
  const different = yearsWhere(exact.differences, (value) => value !== 0n);
  const negative = yearsWhere(exact.grossNets, (value) => value < 0n);
  return {
    effect: different.count ? "roundingOnly" : "sameEveryYear",
    coverage: exact.full ? "full" : "partial",
    firstDifferentYear: different.first,
    differentYears: different.count,
    grossNegative: negative.count ? "rounding" : "none",
    firstNegativeYear: negative.first,
    negativeYears: negative.count,
  };
}
