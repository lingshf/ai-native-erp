// FAMA-57 (D1213 ③, S63 rules 23, 27 and 31): the one place MA-24's claims are decided. The
// calculation (economic-value-added-calc.ts) calls it once with the exact EVA and net profit and
// puts the answer in `result.claims`; the page, the demo answer and the Copilot instruction only
// read it. Neither claim compares the shown ROIC with the cost rate.

/** The exact EVA and net profit, in cents. */
export interface EconomicValueAddedExact {
  readonly eva: bigint;
  readonly netProfit: bigint;
}

/** Each claim's values. */
export const economicValueAddedClaimValues = {
  value: ["created", "breakEven", "destroyed"],
  profit: ["profitable", "notProfitable"],
} as const;
type Values = typeof economicValueAddedClaimValues;

/** What may be said about one result: whether value was created, and whether NI is positive. */
export interface EconomicValueAddedClaims {
  readonly value: Values["value"][number];
  readonly profit: Values["profit"][number];
}

function valueClaim(eva: bigint): EconomicValueAddedClaims["value"] {
  if (eva === 0n) return "breakEven";
  return eva > 0n ? "created" : "destroyed";
}

/** S63 rule 27: MA-24's only claim gate, called once by the calculation. */
export function economicValueAddedClaims({
  eva,
  netProfit,
}: EconomicValueAddedExact): EconomicValueAddedClaims {
  return { value: valueClaim(eva), profit: netProfit > 0n ? "profitable" : "notProfitable" };
}
