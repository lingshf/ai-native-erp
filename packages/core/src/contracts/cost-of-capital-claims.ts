// FAMA-56 (D1195 ③, S63 rules 23, 27 and 31): the one place MA-23's claims are decided. The
// calculation (cost-of-capital-calc.ts) calls it once with its shown component costs and puts the
// answer in `result.claims`; the page, the demo answer and the Copilot instruction only read it.

/** The shown (already rounded) component costs in 0.01 percentage points, and D in cents. */
export interface CostOfCapitalShown {
  readonly debtValue: bigint;
  readonly afterTaxDebt: bigint;
  readonly equityCapm: bigint;
  readonly equityDdm: bigint;
}

/** Each claim's values. */
export const costOfCapitalClaimValues = {
  debt: ["absent", "cheaper", "notCheaper"],
  equityGap: ["capmHigher", "ddmHigher", "equal"],
} as const;
type Values = typeof costOfCapitalClaimValues;

/** What may be said about one result: the debt claim and how the two equity estimates compare. */
export interface CostOfCapitalClaims {
  readonly debt: Values["debt"][number];
  readonly equityGap: Values["equityGap"][number];
}

const min = (a: bigint, b: bigint) => (a < b ? a : b);

function debtClaim(shown: CostOfCapitalShown): CostOfCapitalClaims["debt"] {
  if (shown.debtValue === 0n) return "absent";
  const cheapestEquity = min(shown.equityCapm, shown.equityDdm);
  return shown.afterTaxDebt < cheapestEquity ? "cheaper" : "notCheaper";
}

function equityGapClaim({ equityCapm, equityDdm }: CostOfCapitalShown) {
  if (equityCapm === equityDdm) return "equal";
  return equityCapm > equityDdm ? "capmHigher" : "ddmHigher";
}

/** S63 rule 27: MA-23's only claim gate, called once by the calculation. */
export function costOfCapitalClaims(shown: CostOfCapitalShown): CostOfCapitalClaims {
  return { debt: debtClaim(shown), equityGap: equityGapClaim(shown) };
}
