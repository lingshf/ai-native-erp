// FAMA-69 (D1271): shared helpers for FA-36's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 branch (the three claims), the reachable branches and
// the claim sentences with digits grouped as the page shows them.
import {
  type AccountingPolicyChangeFigures,
  type AccountingPolicyChangeInput,
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeFieldText,
  calculateAccountingPolicyChange,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: AccountingPolicyChangeInput): AccountingPolicyChangeFigures {
  const result = calculateAccountingPolicyChange(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: AccountingPolicyChangeInput): string[] {
  const result = calculateAccountingPolicyChange(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's three claims, as one line. */
export const branchOf = (input: AccountingPolicyChangeInput) => {
  const { method, cumulative, current } = figuresOf(input).claims;
  return `${method} ${cumulative} ${current}`;
};

/** The three directions of a computed cumulative effect and of this year's effect. */
const directions = ["increase", "decrease", "none"] as const;
const heads = [
  ...directions.map((cumulative) => `retrospective_application ${cumulative}`),
  "prospective_application not_determined",
];

/**
 * The twelve reachable D990 branches (D1271 ④): a retrospective application meets every computed
 * cumulative direction, a prospective one only `not_determined`; each meets every current effect.
 */
export const everyBranch = heads.flatMap((head) =>
  directions.map((current) => `${head} ${current}`),
);

/** "-50000.00" → "-50,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, the amounts grouped. */
export function claimText(language: Language, input: AccountingPolicyChangeInput) {
  const figures = figuresOf(input);
  const currentDifference = accountingPolicyChangeFieldText(
    "currentDifference",
    input.currentDifference,
  );
  return accountingPolicyChangeClaimText(
    language,
    figures.claims,
    accountingPolicyChangeClaimFigures({ ...figures, currentDifference }, grouped),
  );
}
