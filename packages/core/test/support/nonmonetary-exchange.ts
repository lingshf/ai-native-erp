// FAMA-62 (D1240): shared helpers for FA-31's core tests — the page's calculation of a wire input,
// its field issues as "field code" and its whole-set rule codes.
import {
  calculateNonmonetaryExchange,
  type NonmonetaryExchangeFigures,
  type NonmonetaryExchangeInput,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: NonmonetaryExchangeInput): NonmonetaryExchangeFigures {
  const result = calculateNonmonetaryExchange(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: NonmonetaryExchangeInput): string[] {
  const result = calculateNonmonetaryExchange(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The whole-set rule codes in order; empty when the input calculates or a field is wrong. */
export function ruleCodesOf(input: NonmonetaryExchangeInput): string[] {
  const result = calculateNonmonetaryExchange(input);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's claims, the boot direction and whether the comparison applies, as one line. */
export const branchOf = (input: NonmonetaryExchangeInput) => {
  const { claims, alternative } = figuresOf(input);
  const missing = alternative ? "" : " alternativeMissing";
  return `${claims.basis} ${claims.gainLoss} ${input.bootDirection}${missing}`;
};

/** The 13 D990 branches: fairValue × 3 claims × 3 directions, carrying × 3, and k's. */
export const everyBranch = [
  ...["gain", "none", "loss"].flatMap((gainLoss) =>
    ["none", "paid", "received"].map((direction) => `fairValue ${gainLoss} ${direction}`),
  ),
  "fairValue gain received alternativeMissing",
  ...["none", "paid", "received"].map((direction) => `carryingAmount none ${direction}`),
];
