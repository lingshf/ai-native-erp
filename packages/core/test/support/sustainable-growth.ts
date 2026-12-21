// FAMA-80 (D1316): shared helpers for MA-36's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the claim sentences with digits
// grouped as the page shows them, and an oracle written from the task book's formulas as exact
// fractions of 1 (ROE, b, gp, g and the required retention), independent of the BigInt units the
// calculation holds.
import {
  calculateSustainableGrowth,
  type SustainableGrowthFigures,
  type SustainableGrowthInput,
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthFieldIssues,
} from "@erp/core/contracts/sustainable-growth";

/** The figures of a valid input that keeps the whole-set rule. */
export function figuresOf(input: SustainableGrowthInput): SustainableGrowthFigures {
  const result = calculateSustainableGrowth(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<SustainableGrowthInput>): string[] {
  const result = calculateSustainableGrowth(input as SustainableGrowthInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Only the field issues as "field code": the whole-set rule is not judged. */
export const fieldCodesOf = (input: Partial<SustainableGrowthInput>) =>
  sustainableGrowthFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

/** "99999999999900.00" → "99,999,999,999,900.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** A decimal string as whole units of its last place. */
export const units = (text: string) => BigInt(text.replace(".", ""));

export type Language = "zh" | "en";

/** The method sentence, then the gap claim, figures grouped. */
export function claimText(language: Language, input: SustainableGrowthInput) {
  const result = figuresOf(input);
  const figures = sustainableGrowthClaimFigures(
    result,
    sustainableGrowthClaimInputs(input),
    grouped,
  );
  return sustainableGrowthClaimText(language, result.claims, figures);
}

/** An exact value as numerator and positive denominator. */
export type Fraction = readonly [bigint, bigint];
/** Whether a ≤ b. */
export const atMost = ([a, b]: Fraction, [c, d]: Fraction) => a * d <= c * b;

/** "12.34" as the fraction 12.34 ÷ 100 of 1 (a percentage) or of one (a multiple). */
const ratio = (text: string, per: bigint): Fraction => [units(Number(text).toFixed(2)), per];

/** The task book's formulas on the exact rates, each as a fraction of 1. */
export function oracleOf(input: SustainableGrowthInput) {
  const [pm, pmD] = ratio(input.profitMargin, 10_000n);
  const [at, atD] = ratio(input.assetTurnover, 100n);
  const [em, emD] = ratio(input.equityMultiplier, 100n);
  const retention = ratio(input.retentionRatio, 10_000n);
  const planned = ratio(input.plannedGrowth, 10_000n);
  const roe: Fraction = [pm * at * em, pmD * atD * emD];
  const x: Fraction = [roe[0] * retention[0], roe[1] * retention[1]];
  const growth: Fraction = [x[0], x[1] - x[0]];
  const required: Fraction = [planned[0] * roe[1], (planned[1] + planned[0]) * roe[0]];
  return { roe, retention, planned, x, growth, required };
}

/** A fraction of 1 as a percentage to two places, rounded once half away from zero. */
export function percentOf([numerator, denominator]: Fraction) {
  const whole = (2n * numerator * 10_000n + denominator) / (2n * denominator);
  return `${whole / 100n}.${String(whole % 100n).padStart(2, "0")}`;
}
