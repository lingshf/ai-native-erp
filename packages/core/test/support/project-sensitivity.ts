// FAMA-87 (D1332): shared helpers for MA-40's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the claim sentences with digits
// grouped as the page shows them, and an oracle written from the task book's formulas as exact
// fractions in yuan, independent of the calculation's code: the annuity factor summed year by
// year, each break-even value found from the NPV's slope in that variable alone.
import {
  calculateProjectSensitivity,
  type ProjectSensitivityFigures,
  type ProjectSensitivityInput,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityFieldIssues,
} from "@erp/core/contracts/project-sensitivity";

/** The figures of a valid input that keeps both whole-set rules. */
export function figuresOf(input: ProjectSensitivityInput): ProjectSensitivityFigures {
  const result = calculateProjectSensitivity(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The figures as the textbook's expectations hold them: the NPV table, coefficients, claims. */
export function shownOf(input: ProjectSensitivityInput) {
  const { status: _, variables, claims, ...table } = figuresOf(input);
  const coefficients = Object.fromEntries(
    Object.entries(variables).map(([variable, row]) => [variable, row.coefficient]),
  );
  return { ...table, coefficients, claims };
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<ProjectSensitivityInput>): string[] {
  const result = calculateProjectSensitivity(input as ProjectSensitivityInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Only the field issues as "field code": the whole-set rules are not judged. */
export const fieldCodesOf = (input: Partial<ProjectSensitivityInput>) =>
  projectSensitivityFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

/** "82341.62" → "82,341.62" and "-88243.79" → "-88,243.79", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The method and price sentences, then the runnerUp and adverseTen claims, amounts grouped. */
export function claimText(language: Language, input: ProjectSensitivityInput) {
  const result = figuresOf(input);
  const figures = projectSensitivityClaimFigures(result, input, grouped);
  return projectSensitivityClaimText(language, result.claims, figures);
}

/** An exact value as numerator and positive denominator. */
export type Fraction = readonly [bigint, bigint];
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
const fraction = (numerator: bigint, denominator = 1n): Fraction => {
  const divisor = gcd(numerator, denominator) * (denominator < 0n ? -1n : 1n);
  return [numerator / divisor, denominator / divisor];
};
const add = ([a, b]: Fraction, [c, d]: Fraction) => fraction(a * d + c * b, b * d);
const sub = (x: Fraction, [c, d]: Fraction) => add(x, [-c, d]);
const mul = ([a, b]: Fraction, [c, d]: Fraction) => fraction(a * c, b * d);
const div = ([a, b]: Fraction, [c, d]: Fraction) => fraction(a * d, b * c);
export const sizeOf = ([a, b]: Fraction): Fraction => [a < 0n ? -a : a, b];
/** Negative, zero or positive as a − b is. */
export const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
const ZERO = fraction(0n);
const ONE = fraction(1n);
const TEN_PERCENT = fraction(1n, 10n);

/** A text with up to two places as an exact fraction. */
const exactOf = (text: string) => {
  const [whole = "0", places = ""] = text.trim().split(".");
  return fraction(BigInt(whole + places.padEnd(2, "0")), 100n);
};

/** An exact value rounded once to `places`, half away from zero, without grouping. */
export function rounded([numerator, denominator]: Fraction, places: number) {
  const scaled = numerator * 10n ** BigInt(places);
  const size = (2n * (scaled < 0n ? -scaled : scaled) + denominator) / (2n * denominator);
  const digits = String(size).padStart(places + 1, "0");
  const sign = scaled < 0n && size > 0n ? "-" : "";
  return `${sign}${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

export const variables = [
  "price",
  "volume",
  "unitVariableCost",
  "fixedCost",
  "investment",
] as const;
export type Variable = (typeof variables)[number];
export type Values = Readonly<Record<Variable, Fraction>>;

/** The project: the five variables exact (the volume in units), the life, T and A. */
export function projectOf(input: ProjectSensitivityInput) {
  const life = BigInt(input.life.trim());
  const rate = exactOf(input.discountRate);
  const discount = div(ONE, add(ONE, div(rate, fraction(100n))));
  // A = Σ 1 ÷ (1 + r)ᵗ for t = 1…n, summed year by year.
  let annuity = ZERO;
  for (let factor = discount, year = 1n; year <= life; factor = mul(factor, discount), year++)
    annuity = add(annuity, factor);
  const values: Values = {
    price: exactOf(input.price),
    volume: fraction(BigInt(input.volume.trim())),
    unitVariableCost: exactOf(input.unitVariableCost),
    fixedCost: exactOf(input.fixedCost),
    investment: exactOf(input.investment),
  };
  return {
    values,
    life: fraction(life),
    tax: div(exactOf(input.taxRate), fraction(100n)),
    annuity,
  };
}
export type Project = ReturnType<typeof projectOf>;

const marginOf = (v: Values) => sub(v.price, v.unitVariableCost);
const depreciationOf = (pj: Project, v: Values) => div(v.investment, pj.life);
/** OCF = (Q × m − F) × (1 − T) + D × T. */
function cashFlowOf(pj: Project, v: Values) {
  const profit = sub(mul(v.volume, marginOf(v)), v.fixedCost);
  return add(mul(profit, sub(ONE, pj.tax)), mul(depreciationOf(pj, v), pj.tax));
}
/** NPV = OCF × A − I, for any values of the five variables. */
export const npvOf = (pj: Project, v: Values) =>
  sub(mul(cashFlowOf(pj, v), pj.annuity), v.investment);

/** The values with `variable` alone set to `value`. */
export const withValue = (v: Values, variable: Variable, value: Fraction): Values => ({
  ...v,
  [variable]: value,
});

/** Each variable's exact figures: its NPV +10%, coefficient, and break-even from the slope. */
export function sensitivityOf(pj: Project) {
  const npv = npvOf(pj, pj.values);
  const rows = variables.map((variable) => {
    const base = pj.values[variable];
    const up = npvOf(pj, withValue(pj.values, variable, mul(base, add(ONE, TEN_PERCENT))));
    const coefficient = div(div(sub(up, npv), npv), TEN_PERCENT);
    // NPV is linear in each variable alone: it moves (up − npv) per 10% of the base.
    const breakEven = sub(base, div(mul(npv, mul(base, TEN_PERCENT)), sub(up, npv)));
    return [variable, { breakEven, change: div(sub(breakEven, base), base), up, coefficient }];
  });
  return {
    npv,
    rows: Object.fromEntries(rows) as Record<
      Variable,
      { breakEven: Fraction; change: Fraction; up: Fraction; coefficient: Fraction }
    >,
  };
}

/** What the task book says the page shows, or the first whole-set rule broken. */
export function oracleOf(input: ProjectSensitivityInput) {
  const pj = projectOf(input);
  const v = pj.values;
  const npv = npvOf(pj, v);
  const invalid = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (compare(npv, ZERO) <= 0) return invalid("npv_not_positive");
  const { rows } = sensitivityOf(pj);
  const sizes = variables.map((variable) => sizeOf(rows[variable].coefficient));
  if (sizes.some((size) => compare(size, fraction(10_000n)) > 0 || compare(size, TEN_PERCENT) < 0))
    return invalid("sensitivity_out_of_range");
  const [volume, cost] = [sizes[1] as Fraction, sizes[2] as Fraction];
  const versus = compare(volume, cost);
  const fragile = variables.filter((_, at) => compare(sizes[at] as Fraction, fraction(10n)) >= 0);
  return {
    status: "calculated",
    contributionMargin: rounded(marginOf(v), 2),
    depreciation: rounded(depreciationOf(pj, v), 2),
    operatingCashFlow: rounded(cashFlowOf(pj, v), 2),
    annuityFactor: rounded(pj.annuity, 4),
    presentValue: rounded(add(npv, v.investment), 2),
    netPresentValue: rounded(npv, 2),
    variables: Object.fromEntries(
      variables.map((variable) => {
        const row = rows[variable];
        const shown = {
          breakEven: rounded(row.breakEven, 2),
          change: rounded(mul(row.change, fraction(100n)), 2),
          npvAtTenPercent: rounded(row.up, 2),
          coefficient: rounded(row.coefficient, 2),
        };
        return [variable, shown];
      }),
    ),
    claims: {
      runnerUp: versus === 0n ? "tie" : versus > 0n ? "volume" : "unitVariableCost",
      adverseTen: { kind: fragile.length ? "fragile" : "robust", variables: fragile },
    },
  };
}
