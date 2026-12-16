// FAMA-63 (D1251 ④, S63 rules 23, 27 and 31): the one place FA-32's claim is decided. The
// calculation (fx-statement-translation-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it.

/** The claim's values. */
export const fxStatementTranslationClaimValues = {
  differenceSign: ["gain", "loss", "none"],
} as const;
export type FxStatementTranslationDifferenceSign =
  (typeof fxStatementTranslationClaimValues)["differenceSign"][number];

/** What may be said about one result: the direction of this year's translation difference. */
export interface FxStatementTranslationClaims {
  readonly differenceSign: FxStatementTranslationDifferenceSign;
}

/** The exact fact the claim rests on: this year's rounded translation difference in cents. */
export interface FxStatementTranslationExact {
  readonly translationDifference: bigint;
}

/** S63 rule 27: FA-32's only claim gate, read from the rounded difference. */
export function fxStatementTranslationClaims({
  translationDifference,
}: FxStatementTranslationExact): FxStatementTranslationClaims {
  if (translationDifference === 0n) return { differenceSign: "none" };
  return { differenceSign: translationDifference > 0n ? "gain" : "loss" };
}
