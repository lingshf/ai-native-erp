// FAMA-83 (D1322): shared helpers for MA-38's core tests — the page's calculation of a wire input,
// its field issues as "field code", the claim sentences as the page shows them, and an oracle
// written from the task book's formulas as exact fractions of 1 (Rp, σp², σ̄, σA and σB),
// independent of the BigInt units and the integer square root the calculation holds.
import {
  calculatePortfolioRisk,
  type PortfolioRiskFigures,
  type PortfolioRiskInput,
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskFieldIssues,
} from "@erp/core/contracts/portfolio-risk";

/** The figures of a valid input. */
export function figuresOf(input: PortfolioRiskInput): PortfolioRiskFigures {
  const result = calculatePortfolioRisk(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code"; empty when valid. */
export function codesOf(input: Partial<PortfolioRiskInput>): string[] {
  const result = calculatePortfolioRisk(input as PortfolioRiskInput);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** Only the field issues as "field code", straight from the field rules. */
export const fieldCodesOf = (input: Partial<PortfolioRiskInput>) =>
  portfolioRiskFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

export type Language = "zh" | "en";

/** The method sentence, then the diversification claim. */
export function claimText(language: Language, input: PortfolioRiskInput) {
  const result = figuresOf(input);
  return portfolioRiskClaimText(language, result.claims, portfolioRiskClaimFigures(result, input));
}

/** An exact value as numerator and positive denominator. */
export type Fraction = readonly [bigint, bigint];
/** Whether a < b. */
export const below = ([a, b]: Fraction, [c, d]: Fraction) => a * d < c * b;
/** Whether a = b. */
export const same = ([a, b]: Fraction, [c, d]: Fraction) => a * d === c * b;

/** "-0.2", "12" or "12.34" as whole hundredths, read from the text alone. */
function hundredthsOf(text: string) {
  const trimmed = text.trim();
  const negative = trimmed.startsWith("-");
  const [whole = "", part = ""] = trimmed.replace("-", "").split(".");
  const size = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
  return negative ? -size : size;
}
const ONE = 10_000n;

/** The task book's formulas on the exact inputs, each as a fraction of 1 (σp as its square). */
export function oracleOf(input: PortfolioRiskInput) {
  const [returnA, stdDevA, returnB, stdDevB, weightA] = [
    input.returnA,
    input.stdDevA,
    input.returnB,
    input.stdDevB,
    input.weightA,
  ].map(hundredthsOf) as [bigint, bigint, bigint, bigint, bigint];
  const rho = hundredthsOf(input.correlation);
  const weightB = ONE - weightA;
  const a = weightA * stdDevA;
  const b = weightB * stdDevB;
  const scale = ONE * ONE;
  return {
    weightB: [weightB, ONE] as Fraction,
    portfolioReturn: [weightA * returnA + weightB * returnB, scale] as Fraction,
    variance: [100n * (a * a + b * b) + 2n * rho * a * b, 100n * scale * scale] as Fraction,
    weightedStdDev: [a + b, scale] as Fraction,
    stdDevs: [
      [stdDevA, ONE],
      [stdDevB, ONE],
    ] as Fraction[],
    product: a * b,
    rho,
  };
}

/** A fraction of 1 as a percentage to two places, rounded once half away from zero. */
export function percentOf([numerator, denominator]: Fraction) {
  return shown((2n * numerator * 10_000n + denominator) / (2n * denominator));
}

/**
 * The square root of a fraction of 1 as a percentage to two places, rounded half up: the largest
 * n with (n − ½)² ≤ value × 10^8, found by bisection rather than by a square root.
 */
export function rootPercentOf([numerator, denominator]: Fraction) {
  const fits = (n: bigint) => (2n * n - 1n) ** 2n * denominator <= 4n * numerator * 10n ** 8n;
  let [low, high] = [0n, 10_001n];
  while (high - low > 1n) {
    const middle = (low + high) / 2n;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return shown(low);
}

const shown = (hundredths: bigint) =>
  `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}`;
