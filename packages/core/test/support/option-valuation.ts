// FAMA-78 (D1312): shared helpers for MA-35's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the D990 cell (the two claims),
// the claim and detail sentences with digits grouped as the page shows them, and the two
// principles' exact values (replication against risk neutrality) checked as fractions.
import {
  calculateOptionValuation,
  type OptionValuationFigures,
  type OptionValuationInput,
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationFieldIssues,
} from "@erp/core/contracts/option-valuation";
import { optionValuationExact } from "../../src/contracts/option-valuation-calc.ts";
import { optionValuationUnits } from "../../src/contracts/option-valuation-fields.ts";

/** The figures of a valid input that keeps the whole-set rule. */
export function figuresOf(input: OptionValuationInput): OptionValuationFigures {
  const result = calculateOptionValuation(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<OptionValuationInput>): string[] {
  const result = calculateOptionValuation(input as OptionValuationInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Only the field issues as "field code": the whole-set rule is not judged. */
export const fieldCodesOf = (input: Partial<OptionValuationInput>) =>
  optionValuationFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

/** The result's two claims, as one line. */
export const cellOf = (input: OptionValuationInput) => {
  const { moneyness, timeValue } = figuresOf(input).claims;
  return `${moneyness} ${timeValue}`;
};

/** The four D990 cells (D1312 ⑤): moneyness × timeValue, all reachable. */
export const everyCell = ["inTheMoney", "notInTheMoney"].flatMap((moneyness) =>
  ["hasTimeValue", "noTimeValue"].map((timeValue) => `${moneyness} ${timeValue}`),
);

/** "109999999.89" → "109,999,999.89", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** A decimal string as whole units of its last place. */
export const units = (text: string) => BigInt(text.replace(".", ""));

export type Language = "zh" | "en";

/** The two claim sentences, then the detail sentence, amounts grouped. */
export function claimText(language: Language, input: OptionValuationInput) {
  const result = figuresOf(input);
  const figures = optionValuationClaimFigures(result, optionValuationClaimInputs(input), grouped);
  return optionValuationClaimText(language, result.claims, figures);
}

/** An exact value as numerator and positive denominator. */
export type Fraction = readonly [bigint, bigint];
const R = 10_000n;
export const plus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
export const minus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d - c * b, b * d];
export const times = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * c, b * d];
export const over = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d, b * c];
export const floorAtZero = (value: Fraction): Fraction => (value[0] > 0n ? value : [0n, 1n]);
/** Whether two fractions are the same number. */
export const same = ([a, b]: Fraction, [c, d]: Fraction) => a * d === c * b;

/** The call and put as the calculation holds them, and as each principle's own formula gives them. */
export interface OptionValuationPrinciples {
  readonly probability: Fraction;
  readonly hedgeRatio: readonly [held: Fraction, fromPayoffs: Fraction];
  readonly borrowing: readonly [held: Fraction, fromPayoffs: Fraction];
  readonly call: readonly [held: Fraction, replicated: Fraction, riskNeutral: Fraction];
  readonly put: readonly [held: Fraction, byParity: Fraction, riskNeutral: Fraction];
}

/**
 * Both principles at the exact values (D1312 计算), in cents: replication (C = H × S0 − B), put-call
 * parity (P = C − S0 + K ÷ (1 + r)) and the risk-neutral expectation of each payoff discounted at r.
 */
export function principlesOf(input: OptionValuationInput): OptionValuationPrinciples {
  const { stockPrice, strikePrice, riskFreeRate } = optionValuationUnits(input);
  const exact = optionValuationExact(optionValuationUnits(input));
  const [Su, Sd, Cu, Cd, H, B, C, p, P] = [
    exact.upPrice,
    exact.downPrice,
    exact.upPayoff,
    exact.downPayoff,
    exact.hedgeRatio,
    exact.borrowing,
    exact.callValue,
    exact.upProbability,
    exact.putValue,
  ].map(({ numerator, denominator }): Fraction => [numerator, denominator]);
  const S: Fraction = [stockPrice, 1n];
  const K: Fraction = [strikePrice, 1n];
  const growth: Fraction = [R + riskFreeRate, R];
  const discounted = (up: Fraction, down: Fraction) =>
    over(plus(times(p, up), times(minus([1n, 1n], p), down)), growth);
  const hedgeRatio = over(minus(Cu, Cd), minus(Su, Sd));
  const putPayoffs = [floorAtZero(minus(K, Su)), floorAtZero(minus(K, Sd))] as const;
  return {
    probability: p,
    hedgeRatio: [H, hedgeRatio],
    borrowing: [B, over(minus(times(hedgeRatio, Sd), Cd), growth)],
    call: [C, minus(times(H, S), B), discounted(Cu, Cd)],
    put: [P, plus(minus(C, S), over(K, growth)), discounted(...putPayoffs)],
  };
}
