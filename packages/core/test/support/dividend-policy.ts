// FAMA-68 (D1265): shared helpers for MA-28's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 branch (the two claims) and the claim sentences with
// digits grouped and the payout ratio shown as the page shows them.
import {
  calculateDividendPolicy,
  type DividendPolicyFigures,
  type DividendPolicyInput,
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyPayoutText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: DividendPolicyInput): DividendPolicyFigures {
  const result = calculateDividendPolicy(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: DividendPolicyInput): string[] {
  const result = calculateDividendPolicy(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const branchOf = (input: DividendPolicyInput) => {
  const { residual, comparison } = figuresOf(input).claims;
  return `${residual} ${comparison}`;
};

/** The five reachable D990 branches (D1265 ④): `none residual_higher` cannot happen. */
export const everyBranch = [
  "pays residual_higher",
  "pays fixed_higher",
  "pays equal",
  "none fixed_higher",
  "none equal",
];

/** "-50000.00" → "-50,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped and p shown as a percentage. */
export function claimText(language: Language, input: DividendPolicyInput) {
  const figures = figuresOf(input);
  return dividendPolicyClaimText(
    language,
    figures.claims,
    dividendPolicyClaimFigures(figures, dividendPolicyPayoutText(input.payoutRatio), grouped),
  );
}
