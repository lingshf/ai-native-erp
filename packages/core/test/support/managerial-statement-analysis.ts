// FAMA-89 (D1337): shared helpers for MA-41's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the claim sentences with digits
// grouped as the page shows them, and an oracle written from the task book's formulas as exact
// fractions, independent of the calculation's code: each year's ratios from its five amounts, then
// the chain substitution F0 → F1 → F2 → F3 by the improved DuPont identity ROE = R + (R − i) × L.
import {
  calculateManagerialStatementAnalysis,
  type ManagerialStatementAnalysisFigures,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisFieldIssues,
  managerialStatementAnalysisMethodText,
} from "@erp/core/contracts/managerial-statement-analysis";

/** The figures of a valid input that keeps all three whole-set rules. */
export function figuresOf(
  input: ManagerialStatementAnalysisInput,
): ManagerialStatementAnalysisFigures {
  const result = calculateManagerialStatementAnalysis(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The figures as the textbook's expectations hold them: both years, steps, effects, claims. */
export function shownOf(input: ManagerialStatementAnalysisInput) {
  const { status: _, ...shown } = figuresOf(input);
  return shown;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<ManagerialStatementAnalysisInput>): string[] {
  const result = calculateManagerialStatementAnalysis(input as ManagerialStatementAnalysisInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Only the field issues as "field code": the whole-set rules are not judged. */
export const fieldCodesOf = (input: Partial<ManagerialStatementAnalysisInput>) =>
  managerialStatementAnalysisFieldIssues(input).map(({ field, code }) => `${field} ${code}`);

/** "1600000.00" → "1,600,000.00" and "-1020000.00" → "-1,020,000.00", as the page groups. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The method sentence, then the factor, spread and mainDriver sentences, figures grouped. */
export function claimText(language: Language, input: ManagerialStatementAnalysisInput) {
  const result = figuresOf(input);
  const figures = managerialStatementAnalysisClaimFigures(result, input, grouped);
  return [
    managerialStatementAnalysisMethodText(language, figures),
    ...managerialStatementAnalysisClaimText(language, result.claims, figures),
  ];
}

/** An exact value as numerator and positive denominator, reduced. */
export type Fraction = readonly [bigint, bigint];
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
const fraction = (numerator: bigint, denominator = 1n): Fraction => {
  const divisor = gcd(numerator, denominator) * (denominator < 0n ? -1n : 1n);
  return [numerator / divisor, denominator / divisor];
};
export const add = ([a, b]: Fraction, [c, d]: Fraction) => fraction(a * d + c * b, b * d);
export const sub = (x: Fraction, [c, d]: Fraction) => add(x, [-c, d]);
const mul = ([a, b]: Fraction, [c, d]: Fraction) => fraction(a * c, b * d);
const div = ([a, b]: Fraction, [c, d]: Fraction) => fraction(a * d, b * c);
export const sizeOf = ([a, b]: Fraction): Fraction => [a < 0n ? -a : a, b];
/** Negative, zero or positive as a − b is. */
export const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
export const ZERO = fraction(0n);
const HUNDRED = fraction(100n);

/** A text with up to two places as an exact fraction of yuan. */
const exactOf = (text: string) => {
  const [whole = "0", places = ""] = text.trim().split(".");
  return fraction(BigInt(whole + places.padEnd(2, "0")), 100n);
};

/** An exact value rounded once to two places, half away from zero, without grouping. */
export function rounded([numerator, denominator]: Fraction) {
  const scaled = numerator * 100n;
  const size = (2n * (scaled < 0n ? -scaled : scaled) + denominator) / (2n * denominator);
  const digits = String(size).padStart(3, "0");
  const sign = scaled < 0n && size > 0n ? "-" : "";
  return `${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
/** A fraction shown as a percentage to two places. */
const percent = (value: Fraction) => rounded(mul(value, HUNDRED));

/** One year's five amounts, exact. */
export interface Year {
  readonly S: Fraction;
  readonly P: Fraction;
  readonly I: Fraction;
  readonly A: Fraction;
  readonly D: Fraction;
}
export function yearsOf(input: ManagerialStatementAnalysisInput): readonly [Year, Year] {
  const year = (at: "prior" | "current"): Year => ({
    S: exactOf(input[`${at}Revenue`]),
    P: exactOf(input[`${at}OperatingProfit`]),
    I: exactOf(input[`${at}Interest`]),
    A: exactOf(input[`${at}NetOperatingAssets`]),
    D: exactOf(input[`${at}NetDebt`]),
  });
  return [year("prior"), year("current")];
}

/** The improved DuPont system of one year: E = A − D, R = P ÷ A, i = I ÷ D, L = D ÷ E. */
export function ratiosOf({ S, P, I, A, D }: Year) {
  const E = sub(A, D);
  const R = div(P, A);
  const i = div(I, D);
  const s = sub(R, i);
  const L = div(D, E);
  return { E, N: sub(P, I), PM: div(P, S), AT: div(S, A), R, i, s, L, c: mul(s, L) };
}
export type Ratios = ReturnType<typeof ratiosOf>;

/** ROE by the identity R + (R − i) × L, for any mix of the three factors. */
export const dupont = (R: Fraction, i: Fraction, L: Fraction) => add(R, mul(sub(R, i), L));

/** The chain substitution: F0…F3, the three effects, and ROE's change as N ÷ E's. */
export function substitutionOf(prior: Ratios, current: Ratios) {
  const F = [
    dupont(prior.R, prior.i, prior.L),
    dupont(current.R, prior.i, prior.L),
    dupont(current.R, current.i, prior.L),
    dupont(current.R, current.i, current.L),
  ] as const;
  const effects = [sub(F[1], F[0]), sub(F[2], F[1]), sub(F[3], F[2])] as const;
  return { F, effects, total: sub(div(current.N, current.E), div(prior.N, prior.E)) };
}

const drivers = ["operating", "interestRate", "leverage"] as const;

/** What the task book says the page shows, or the first whole-set rule either year breaks. */
export function oracleOf(input: ManagerialStatementAnalysisInput) {
  const years = yearsOf(input);
  const invalid = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (years.some(({ A, D }) => compare(A, D) <= 0)) return invalid("equity_not_positive");
  if (years.some(({ S, P, I, D }) => compare(P, S) > 0 || compare(I, D) > 0))
    return invalid("rate_over_hundred");
  const overHundred = (part: Fraction, whole: Fraction) => compare(part, mul(HUNDRED, whole)) > 0;
  if (years.some(({ S, A, D }) => overHundred(S, A) || overHundred(D, sub(A, D))))
    return invalid("times_over_hundred");
  const [prior, current] = years.map(ratiosOf) as [Ratios, Ratios];
  const { F, effects, total } = substitutionOf(prior, current);
  const shown = (r: Ratios) => ({
    ...{ equity: rounded(r.E), netProfit: rounded(r.N), operatingMargin: percent(r.PM) },
    ...{ turnover: rounded(r.AT), returnOnNetOperatingAssets: percent(r.R) },
    ...{ interestRate: percent(r.i), spread: percent(r.s), leverage: rounded(r.L) },
    ...{ leverageContribution: percent(r.c), returnOnEquity: percent(add(r.R, r.c)) },
  });
  const sizes = effects.map(sizeOf);
  const leaders = drivers.filter((_, at) =>
    sizes.every((other) => compare(sizes[at] as Fraction, other) >= 0),
  );
  const sign = compare(current.s, ZERO);
  return {
    status: "calculated",
    prior: shown(prior),
    current: shown(current),
    steps: { afterOperating: percent(F[1]), afterInterestRate: percent(F[2]) },
    effects: {
      operating: percent(effects[0]),
      interestRate: percent(effects[1]),
      leverage: percent(effects[2]),
      total: percent(total),
    },
    claims: {
      spread: sign > 0n ? "positive" : sign < 0n ? "negative" : "zero",
      mainDriver: leaders.length === 1 ? leaders[0] : "tie",
    },
  };
}
