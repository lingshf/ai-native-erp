// FAMA-81 (D1319): shared helpers for MA-37's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the claim sentences with digits
// grouped as the page shows them, and an oracle written from the task book's formulas as exact
// fractions of 1 (C, U and E), independent of the BigInt units the calculation holds.
import {
  calculateShortTermFinancing,
  type ShortTermFinancingFigures,
  type ShortTermFinancingInput,
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingFieldIssues,
} from "@erp/core/contracts/short-term-financing";

/** The figures of a valid input that keeps the whole-set rule. */
export function figuresOf(input: ShortTermFinancingInput): ShortTermFinancingFigures {
  const result = calculateShortTermFinancing(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<ShortTermFinancingInput>): string[] {
  const result = calculateShortTermFinancing(input as ShortTermFinancingInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Only the field issues as "field code": the whole-set rule is not judged. */
export const fieldCodesOf = (input: Partial<ShortTermFinancingInput>) =>
  shortTermFinancingFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

/** "359964000.00" → "359,964,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The method sentence, then the financing claim, figures grouped. */
export function claimText(language: Language, input: ShortTermFinancingInput) {
  const result = figuresOf(input);
  const figures = shortTermFinancingClaimFigures(result, input, grouped);
  return shortTermFinancingClaimText(language, result.claims, figures);
}

/** An exact value as numerator and positive denominator. */
export type Fraction = readonly [bigint, bigint];
/** Whether a < b. */
export const below = ([a, b]: Fraction, [c, d]: Fraction) => a * d < c * b;

/** "12.34" as whole units of its last place. */
const units = (text: string) => BigInt(text.replace(".", ""));
/** A percentage's text as hundredths of a percent, i.e. 10^-4 of 1. */
const rate = (text: string) => units(Number(text).toFixed(2));
const ONE = 10_000n;

/** The task book's formulas on the exact rates, each as a fraction of 1. */
export function oracleOf(input: ShortTermFinancingInput) {
  const d = rate(input.discountRate);
  const r = rate(input.loanRate);
  const k = rate(input.compensatingBalance);
  const extraDays = BigInt(input.creditDays) - BigInt(input.discountDays);
  const forgoCost: Fraction = [d * 360n, (ONE - d) * extraDays];
  const usableShare: Fraction = [ONE - k, ONE];
  const effectiveLoanRate: Fraction = [r, ONE - k];
  return { extraDays, forgoCost, usableShare, effectiveLoanRate };
}

/** A fraction of 1 as a percentage to two places, rounded once half away from zero. */
export function percentOf([numerator, denominator]: Fraction) {
  const whole = (2n * numerator * 10_000n + denominator) / (2n * denominator);
  return `${whole / 100n}.${String(whole % 100n).padStart(2, "0")}`;
}
