// FAMA-97 (D1362): MA-45's two claims, decided only here and only on exact values. Each net
// present value and equivalent annuity is an exact fraction with a positive denominator, so every
// comparison is a sign of a cross product. The page, the demo answer and the Copilot instruction
// read `result.claims` and never judge again.

/** Every value each claim can take. */
export const unequalLifeProjectsClaimValues = {
  choice: ["projectA", "projectB", "tie", "neither"],
  naive: ["agrees", "misleads"],
} as const;
export type UnequalLifeProjectsChoice =
  (typeof unequalLifeProjectsClaimValues)["choice"][number];
export type UnequalLifeProjectsNaive = (typeof unequalLifeProjectsClaimValues)["naive"][number];

export interface UnequalLifeProjectsClaims {
  /** Both net present values below zero: neither; else the higher exact annuity, or a tie. */
  readonly choice: UnequalLifeProjectsChoice;
  /** Whether comparing net present values directly ranks the projects as the annuities do. */
  readonly naive: UnequalLifeProjectsNaive;
}

/** An exact fraction; the denominator is positive. */
export interface UnequalLifeProjectsRatio {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** One project's exact net present value and equivalent annuity, both in cents. */
export interface UnequalLifeProjectsBasis {
  readonly netPresentValue: UnequalLifeProjectsRatio;
  readonly equivalentAnnuity: UnequalLifeProjectsRatio;
}

type Sign = -1 | 0 | 1;
const signOf = (value: bigint): Sign => (value > 0n ? 1 : value < 0n ? -1 : 0);

/** sign(a − b) for two fractions with positive denominators. */
const compare = (a: UnequalLifeProjectsRatio, b: UnequalLifeProjectsRatio) =>
  signOf(a.numerator * b.denominator - b.numerator * a.denominator);

const choiceBySign = { [-1]: "projectB", 0: "tie", 1: "projectA" } as const;

/** The two claims from the two projects' exact values. */
export function unequalLifeProjectsClaims(
  a: UnequalLifeProjectsBasis,
  b: UnequalLifeProjectsBasis,
): UnequalLifeProjectsClaims {
  const annuities = compare(a.equivalentAnnuity, b.equivalentAnnuity);
  const values = compare(a.netPresentValue, b.netPresentValue);
  const bothBelowZero = a.netPresentValue.numerator < 0n && b.netPresentValue.numerator < 0n;
  return {
    choice: bothBelowZero ? "neither" : choiceBySign[annuities],
    naive: values === annuities ? "agrees" : "misleads",
  };
}
