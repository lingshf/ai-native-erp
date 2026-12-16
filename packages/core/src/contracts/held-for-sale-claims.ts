// FAMA-64 (D1256 ④, S63 rules 23, 27 and 31): the one place FA-33's claims are decided. The
// calculation (held-for-sale-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it.

/** Each claim's values. */
export const heldForSaleClaimValues = {
  classification: ["impaired", "none"],
  remeasurement: ["impairment", "reversal", "capped", "none"],
} as const;
type Values = typeof heldForSaleClaimValues;
export type HeldForSaleClassification = Values["classification"][number];
export type HeldForSaleRemeasurement = Values["remeasurement"][number];

/** What may be said about one result: the write-down at classification and the reporting date. */
export interface HeldForSaleClaims {
  readonly classification: HeldForSaleClassification;
  readonly remeasurement: HeldForSaleRemeasurement;
}

/** The exact facts the claims rest on, in cents. */
export interface HeldForSaleExact {
  /** The write-down at classification, L0. */
  readonly classificationImpairment: bigint;
  /** The reporting date's net amount less the carrying amount after classification, D1. */
  readonly closingChange: bigint;
  /** The part of an increase above the classification-date carrying amount, U. */
  readonly unrecognisedIncrease: bigint;
}

function remeasurement({
  closingChange,
  unrecognisedIncrease,
}: HeldForSaleExact): HeldForSaleRemeasurement {
  if (closingChange < 0n) return "impairment";
  if (closingChange === 0n) return "none";
  return unrecognisedIncrease > 0n ? "capped" : "reversal";
}

/** S63 rule 27: FA-33's only claim gate. */
export function heldForSaleClaims(exact: HeldForSaleExact): HeldForSaleClaims {
  return {
    classification: exact.classificationImpairment > 0n ? "impaired" : "none",
    remeasurement: remeasurement(exact),
  };
}
