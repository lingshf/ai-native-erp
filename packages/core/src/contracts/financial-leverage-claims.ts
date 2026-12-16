// FAMA-65 (D1258 ④, S63 rules 23, 27 and 31): the one place MA-27's claims are decided. The
// calculation (financial-leverage-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it.

/** Each claim's values. */
export const financialLeverageClaimValues = {
  choice: ["debt", "equity", "indifferent"],
  leverageDefined: ["both", "equityOnly", "neither"],
  shownTie: ["none", "eps", "ebit"],
} as const;
type Values = typeof financialLeverageClaimValues;
export type FinancialLeverageChoice = Values["choice"][number];
export type FinancialLeverageDefined = Values["leverageDefined"][number];
export type FinancialLeverageShownTie = Values["shownTie"][number];

/** What may be said about one result: the better plan, where leverage applies, shown ties. */
export interface FinancialLeverageClaims {
  readonly choice: FinancialLeverageChoice;
  readonly leverageDefined: FinancialLeverageDefined;
  readonly shownTie: FinancialLeverageShownTie;
}

/** The exact facts the claims rest on. */
export interface FinancialLeverageExact {
  /** The sign of EBIT − EBIT*, unrounded. */
  readonly ebitAgainstIndifference: -1n | 0n | 1n;
  /** Whether EBIT exceeds interest plus pre-tax preferred dividends under plan A, and plan B. */
  readonly equityDefined: boolean;
  readonly debtDefined: boolean;
  /** EBIT and EBIT* rounded to the cent, as shown. */
  readonly shownEbit: bigint;
  readonly shownIndifferenceEbit: bigint;
  /** Each plan's EPS rounded to four places, as shown. */
  readonly shownEquityEps: bigint;
  readonly shownDebtEps: bigint;
}

function choice({ ebitAgainstIndifference }: FinancialLeverageExact): FinancialLeverageChoice {
  if (ebitAgainstIndifference > 0n) return "debt";
  return ebitAgainstIndifference < 0n ? "equity" : "indifferent";
}

function leverageDefined(exact: FinancialLeverageExact): FinancialLeverageDefined {
  if (exact.debtDefined) return "both";
  return exact.equityDefined ? "equityOnly" : "neither";
}

/** Two shown figures are the same although the exact ones differ; EBIT's tie comes first. */
function shownTie(exact: FinancialLeverageExact): FinancialLeverageShownTie {
  if (exact.ebitAgainstIndifference === 0n) return "none";
  if (exact.shownEbit === exact.shownIndifferenceEbit) return "ebit";
  return exact.shownEquityEps === exact.shownDebtEps ? "eps" : "none";
}

/** S63 rule 27: MA-27's only claim gate. */
export function financialLeverageClaims(exact: FinancialLeverageExact): FinancialLeverageClaims {
  return {
    choice: choice(exact),
    leverageDefined: leverageDefined(exact),
    shownTie: shownTie(exact),
  };
}
