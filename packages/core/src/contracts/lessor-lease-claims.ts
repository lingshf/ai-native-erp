// FAMA-75 (D1309 ⑥, S63 rules 23, 27 and 31): the one place FA-38's claims are decided. The
// calculation (lessor-lease-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. All four cells are reachable;
// the classification follows from the two claims and is not a third one.

/** Each claim's values. */
export const lessorLeaseClaimValues = {
  term: ["met", "notMet"],
  presentValue: ["met", "notMet"],
} as const;
export type LessorLeaseTest = (typeof lessorLeaseClaimValues)["term"][number];

/** What may be said about one result: whether each classification test is met. */
export interface LessorLeaseClaims {
  readonly term: LessorLeaseTest;
  readonly presentValue: LessorLeaseTest;
}

export type LessorLeaseClassification = "finance" | "operating";

/** The exact figures the claims rest on; both present values share one denominator. */
export interface LessorLeaseExact {
  readonly periods: bigint;
  readonly usefulLife: bigint;
  /** The receipts' present value times the shared denominator. */
  readonly receiptsNumerator: bigint;
  /** The fair value (receipts and residual) times the shared denominator. */
  readonly fairValueNumerator: bigint;
}

const test = (met: boolean): LessorLeaseTest => (met ? "met" : "notMet");

/** S63 rule 27: FA-38's only claim gate; exactly 75% and exactly 90% are met. */
export function lessorLeaseClaims(exact: LessorLeaseExact): LessorLeaseClaims {
  return {
    term: test(4n * exact.periods >= 3n * exact.usefulLife),
    presentValue: test(10n * exact.receiptsNumerator >= 9n * exact.fairValueNumerator),
  };
}

/** Either test met makes a finance lease; otherwise it is an operating lease. */
export const lessorLeaseClassification = (claims: LessorLeaseClaims): LessorLeaseClassification =>
  claims.term === "met" || claims.presentValue === "met" ? "finance" : "operating";
