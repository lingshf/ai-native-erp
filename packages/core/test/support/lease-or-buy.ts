// FAMA-77 (D1311): shared helpers for MA-34's core tests — the case literals (re-exported from
// lease-or-buy-cases.ts), the page's calculation of a wire input, its field issues as "field code",
// the D990 cell (the two claims) and the claim sentences with amounts grouped as the page shows
// them.
import {
  calculateLeaseOrBuy,
  type LeaseOrBuyFigures,
  type LeaseOrBuyInput,
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyFieldText,
} from "@erp/core/contracts/lease-or-buy";
import { type LeaseOrBuyCaseName, leaseOrBuyCases, withSample } from "./lease-or-buy-cases.ts";

export * from "./lease-or-buy-cases.ts";

/** A case's full input. */
export const inputOf = (name: LeaseOrBuyCaseName) => withSample(leaseOrBuyCases[name].changes);

/** x: the lease term longer than the tax life, the whole-set rule broken. */
export const ruleBreak = withSample({ leaseTerm: "9" });
/** The whole-set rule's refusal, the same on the page, in the scope and over HTTP. */
export const refused = {
  status: "invalid",
  issues: [{ path: [], code: "lease_exceeds_tax_life" }],
} as const;

/** The figures of a valid input. */
export function figuresOf(input: LeaseOrBuyInput): LeaseOrBuyFigures {
  const result = calculateLeaseOrBuy(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code"; empty when valid. */
export function codesOf(input: Partial<LeaseOrBuyInput>): string[] {
  const result = calculateLeaseOrBuy(input as LeaseOrBuyInput);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const cellOf = (input: LeaseOrBuyInput) => {
  const { decision, residualTax } = figuresOf(input).claims;
  return `${decision} ${residualTax}`;
};

/** The four D990 cells (D1311 ⑤): decision × residualTax, all reachable. */
export const everyCell = ["leaseBetter", "leaseNotBetter"].flatMap((decision) =>
  ["gainTaxed", "noGainTax"].map((residualTax) => `${decision} ${residualTax}`),
);

/** "-599999999.48" → "-599,999,999.48": the whole part grouped, the places as they are. */
export function grouped(value: string) {
  const [whole = "", places] = value.split(".");
  const digits = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return places === undefined ? digits : `${digits}.${places}`;
}

/** The fifteen rows of a valid input in the book's order, amounts grouped. */
export function rowsOf(input: LeaseOrBuyInput): string[] {
  const { status: _, claims: __, ...rows } = figuresOf(input);
  return Object.values(rows).map(grouped);
}

/** Whole cents (or ten-thousandths) of a grouped row. */
export const units = (row: string) => BigInt(row.replaceAll(",", "").replace(".", ""));

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped as the page shows them. */
export function claimText(language: Language, input: LeaseOrBuyInput) {
  const figures = figuresOf(input);
  const residual = leaseOrBuyFieldText("residualProceeds", input.residualProceeds);
  return leaseOrBuyClaimText(
    language,
    figures.claims,
    leaseOrBuyClaimFigures(figures, residual, grouped),
  );
}
