// FAMA-90 (D1340): FA-44's sample input as the core tests type it, and the helpers they share.
// Typed to two places as the textbook's fa44Inputs (fa44-variable-consideration.ts), which the
// infra scenario test checks it equals.
import {
  calculateVariableConsideration,
  type VariableConsiderationFigures,
  type VariableConsiderationInput,
} from "@erp/core/contracts/variable-consideration";
import { expect } from "vitest";

/** Fixed 1,000,000; 0 at 20%, 100,000 at 30%, 200,000 at 50%; expected value; limit 100,000. */
export const fa44Sample: VariableConsiderationInput = {
  fixedConsideration: "1000000.00",
  amount1: "0.00",
  probability1: "20.00",
  amount2: "100000.00",
  probability2: "30.00",
  amount3: "200000.00",
  probability3: "50.00",
  method: "expectedValue",
  constraintAmount: "100000.00",
};

/** The sample with some fields changed. */
export const withFa44 = (
  change: Partial<VariableConsiderationInput>,
): VariableConsiderationInput => ({ ...fa44Sample, ...change });

/** Probabilities 1–3 as typed, e.g. `probabilities("50", "30", "20")`. */
export const probabilities = (p1: string, p2: string, p3: string) => ({
  probability1: p1,
  probability2: p2,
  probability3: p3,
});

/** The figures of a calculated input, or a failed test. */
export function figuresOf(input: VariableConsiderationInput): VariableConsiderationFigures {
  const result = calculateVariableConsideration(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The two claims of a calculated input as "constraint/methodGap". */
export function combinationOf(input: VariableConsiderationInput) {
  const { constraint, methodGap } = figuresOf(input).claims;
  return `${constraint}/${methodGap}`;
}

/**
 * A calculated input as the task book's 对照用例 table reads it: the three weighted rows; E, M and
 * X; included, constrained and T; G; and the two claims.
 */
export function rowOf(input: VariableConsiderationInput) {
  const got = figuresOf(input);
  const { outcome1, outcome2, outcome3 } = got.weighted;
  return [
    [outcome1, outcome2, outcome3],
    [got.expectedValue, got.mostLikely, got.estimate],
    [got.included, got.constrained, got.transactionPrice],
    got.gap,
    `${got.claims.constraint}/${got.claims.methodGap}`,
  ];
}

/** "130000.00" → 13000000n, whole cents (shown figures and typed amounts alike). */
export function cents(text: string) {
  const [whole = "", fraction = ""] = text.trim().split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
}

/**
 * The tables' relations on the shown figures: included + constrained = X, T = F + included,
 * included ≤ C, and the three shown rows differ from the shown E by at most 0.01.
 */
export function expectRelations(input: VariableConsiderationInput) {
  const got = figuresOf(input);
  const [x, included, constrained, t, e] = [
    got.estimate,
    got.included,
    got.constrained,
    got.transactionPrice,
    got.expectedValue,
  ].map(cents) as [bigint, bigint, bigint, bigint, bigint];
  const rows = Object.values(got.weighted).reduce((sum, row) => sum + cents(row), 0n);
  expect(included + constrained).toBe(x);
  expect(t).toBe(cents(input.fixedConsideration) + included);
  expect(included <= cents(input.constraintAmount)).toBe(true);
  expect(rows - e >= -1n && rows - e <= 1n).toBe(true);
}

/** Each field issue as "field code", or each broken whole-set rule; empty when calculated. */
export function codesOf(input: VariableConsiderationInput): string[] {
  const result = calculateVariableConsideration(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}
