// FAMA-85 (D1327): shared helpers for MA-39's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the claim sentences with digits
// grouped as the page shows them, and an oracle written from the task book's formulas as exact
// fractions (amounts in cents, rates as fractions of 1), independent of the calculation's code.
import {
  type ConvertibleBondFinancingFigures,
  type ConvertibleBondFinancingInput,
  calculateConvertibleBondFinancing,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondFieldIssues,
} from "@erp/core/contracts/convertible-bond";

/** The figures of a valid input that keeps the four whole-set rules. */
export function figuresOf(input: ConvertibleBondFinancingInput): ConvertibleBondFinancingFigures {
  const result = calculateConvertibleBondFinancing(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The figures without the year table, as the textbook's expectations hold them. */
export function shownOf(input: ConvertibleBondFinancingInput) {
  const { years: _, ...shown } = figuresOf(input);
  return shown;
}

/** The year table as the textbook's rows: [year, straight, conversion, floor]. */
export const yearRowsOf = (input: ConvertibleBondFinancingInput) =>
  figuresOf(input).years.map((row) => [
    row.year,
    row.straightValue,
    row.conversionValue,
    row.floorValue,
  ]);

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<ConvertibleBondFinancingInput>): string[] {
  const result = calculateConvertibleBondFinancing(input as ConvertibleBondFinancingInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Only the field issues as "field code": the whole-set rules are not judged. */
export const fieldCodesOf = (input: Partial<ConvertibleBondFinancingInput>) =>
  convertibleBondFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

/** "1402.59" → "1,402.59", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The method sentence, then the conversion and range claims, amounts grouped. */
export function claimText(language: Language, input: ConvertibleBondFinancingInput) {
  const result = figuresOf(input);
  const figures = convertibleBondClaimFigures(result, input, grouped);
  return convertibleBondClaimText(language, result.claims, figures);
}

/** "12.34" or "8" as whole units of its last place: cents, 0.01% or whole. */
export const units = (text: string) => BigInt(text.trim().replace(".", ""));
/** A text with up to two places as hundredths. */
const hundredths = (text: string) => units(Number(text).toFixed(2));

/** An exact value as numerator and positive denominator. */
export type Fraction = readonly [bigint, bigint];
const add = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
/** A fraction of cents rounded once, half away from zero (every value here is ≥ 0). */
export const centsOf = ([numerator, denominator]: Fraction) =>
  (2n * numerator + denominator) / (2n * denominator);
const ONE = 10_000n;

/** The twelve inputs in units: amounts in cents, rates in 0.01%, the rest whole. */
export function unitsOf(input: ConvertibleBondFinancingInput) {
  return {
    F: hundredths(input.faceValue),
    P: hundredths(input.issuePrice),
    c: hundredths(input.couponRate),
    n: BigInt(input.term),
    R: BigInt(input.conversionRatio),
    S0: hundredths(input.sharePrice),
    g: hundredths(input.growthRate),
    k: BigInt(input.callYear),
    C: hundredths(input.callPrice),
    rd: hundredths(input.straightRate),
    T: hundredths(input.taxRate),
    ke: hundredths(input.equityCost),
  };
}
type Units = ReturnType<typeof unitsOf>;

/** The exact net present value at a rate (a fraction of 1) of −P and the flows of years 1, 2, …. */
export function npvAt(P: bigint, flows: readonly bigint[], [rn, rd]: Fraction): Fraction {
  let total: Fraction = [-P, 1n];
  flows.forEach((flow, index) => {
    const year = BigInt(index + 1);
    total = add(total, [flow * rd ** year, (rd + rn) ** year]);
  });
  return total;
}
const signAt = (P: bigint, flows: readonly bigint[], rate: Fraction) =>
  Math.sign(Number(compare(npvAt(P, flows, rate), [0n, 1n])));

/** PB_t: the coupons and the face value of the n − t years left, at rd. */
function straightAt(u: Units, coupon: bigint, year: bigint): Fraction {
  const left = Array.from({ length: Number(u.n - year) }, (_, index) =>
    BigInt(index) === u.n - year - 1n ? coupon + u.F : coupon,
  );
  return left.length ? npvAt(0n, left, [u.rd, ONE]) : [u.F, 1n];
}

/** CV_t = S0 × (1 + g)ᵗ × R. */
const conversionAt = (u: Units, year: bigint): Fraction => [
  u.S0 * u.R * (ONE + u.g) ** year,
  ONE ** year,
];

/** The task book's rows t = 0 … k: each value exact, then rounded once to cents. */
function yearsOf(u: Units, coupon: bigint) {
  return Array.from({ length: Number(u.k) + 1 }, (_, index) => {
    const straight = straightAt(u, coupon, BigInt(index));
    const conversion = conversionAt(u, BigInt(index));
    const floor = compare(straight, conversion) >= 0 ? straight : conversion;
    return [index, centsOf(straight), centsOf(conversion), centsOf(floor)] as const;
  });
}

/**
 * The shown rate in 0.01%: the least s whose upper half point (s + ½) has a negative exact net
 * present value, as the value falls with the rate and a root on the half point rounds up.
 */
function shownIrr(P: bigint, flows: readonly bigint[]) {
  let [low, high] = [0n, 100_000n];
  while (low < high) {
    const middle = (low + high) / 2n;
    if (signAt(P, flows, [2n * middle + 1n, 2n * ONE]) < 0) high = middle;
    else low = middle + 1n;
  }
  return low;
}

/** What the task book says the page computes, or the first whole-set rule broken. */
export function oracleOf(input: ConvertibleBondFinancingInput) {
  const u = unitsOf(input);
  if (u.k > u.n) return { rule: "call_after_term" } as const;
  const kp: Fraction = [u.ke, ONE - u.T];
  if (compare(kp, [u.rd, ONE]) <= 0) return { rule: "range_empty" } as const;
  const coupon = centsOf([u.F * u.c, ONE]);
  const years = yearsOf(u, coupon);
  const conversionAtCall = (years[years.length - 1] as (typeof years)[number])[2];
  const receives = conversionAtCall > u.C ? conversionAtCall : u.C;
  const flows = Array.from({ length: Number(u.k) }, (_, index) =>
    BigInt(index + 1) === u.k ? coupon + receives : coupon,
  );
  if (flows.reduce((sum, flow) => sum + flow, 0n) <= u.P)
    return { rule: "irr_not_positive" } as const;
  if (signAt(u.P, flows, [10n, 1n]) > 0) return { rule: "irr_out_of_range" } as const;
  const range =
    signAt(u.P, flows, [u.rd, ONE]) <= 0
      ? "tooLow"
      : signAt(u.P, flows, kp) >= 0
        ? "tooHigh"
        : "within";
  const conversion = conversionAtCall > u.C ? "convert" : "redeem";
  const preTaxEquityCost = centsOf([u.ke * ONE, ONE - u.T]);
  return {
    coupon,
    years,
    receives,
    flows,
    preTaxCost: shownIrr(u.P, flows),
    preTaxEquityCost,
    claims: { conversion, range },
  } as const;
}
