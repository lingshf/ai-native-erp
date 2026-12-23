import type {
  ManagerialStatementAnalysisUnits,
  ManagerialStatementAnalysisYear,
  ManagerialStatementAnalysisYearUnits,
} from "./managerial-statement-analysis-fields.ts";

// FAMA-89 (D1337 ③): MA-41's exact values. Each ratio and effect is written in closed form as a
// fraction of two cent BigInts with a positive denominator, so it is never reduced (no `gcd`) and
// never meets a float: comparisons cross-multiply and every shown value is rounded once
// (-calc.ts). Both years go through `managerialStatementAnalysisRatios`; the chain substitution
// (RNOA → interest rate → leverage) is `managerialStatementAnalysisSubstitution`.

/** numerator ÷ denominator, the denominator always positive; not reduced. */
export interface Ratio {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

const ratio = (numerator: bigint, denominator: bigint): Ratio => ({ numerator, denominator });
const size = (value: bigint) => (value < 0n ? -value : value);

/** −1, 0 or 1 by the ratio's sign (the denominator is positive). */
export const ratioSign = (value: Ratio): -1 | 0 | 1 =>
  value.numerator < 0n ? -1 : value.numerator > 0n ? 1 : 0;

/** −1, 0 or 1 as |a| is below, equal to or above |b|, by cross-multiplying. */
export function compareSize(a: Ratio, b: Ratio): number {
  const difference = size(a.numerator) * b.denominator - size(b.numerator) * a.denominator;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

/** One year's exact values; equity E = A − D is positive (whole-set rule 1 holds). */
export interface ManagerialStatementAnalysisYearRatios {
  readonly equity: bigint;
  readonly netProfit: bigint;
  readonly operatingMargin: Ratio;
  readonly turnover: Ratio;
  readonly returnOnNetOperatingAssets: Ratio;
  readonly interestRate: Ratio;
  readonly spread: Ratio;
  readonly leverage: Ratio;
  readonly leverageContribution: Ratio;
  readonly returnOnEquity: Ratio;
}

/**
 * PM = P ÷ S, AT = S ÷ A, R = P ÷ A, i = I ÷ D, s = R − i = (P·D − I·A) ÷ (A·D), L = D ÷ E,
 * c = s × L = (P·D − I·A) ÷ (A·E) and ROE = R + c = (P − I) ÷ E, as fractions (not percentages).
 */
export function managerialStatementAnalysisRatios(
  year: ManagerialStatementAnalysisYearUnits,
): ManagerialStatementAnalysisYearRatios {
  const { revenue: S, operatingProfit: P, interest: I, netOperatingAssets: A, netDebt: D } = year;
  const E = A - D;
  const spreadNumerator = P * D - I * A;
  return {
    equity: E,
    netProfit: P - I,
    operatingMargin: ratio(P, S),
    turnover: ratio(S, A),
    returnOnNetOperatingAssets: ratio(P, A),
    interestRate: ratio(I, D),
    spread: ratio(spreadNumerator, A * D),
    leverage: ratio(D, E),
    leverageContribution: ratio(spreadNumerator, A * E),
    returnOnEquity: ratio(P - I, E),
  };
}

/** The three factors in substitution order, which is also the effects' order. */
export const managerialStatementAnalysisDrivers = [
  "operating",
  "interestRate",
  "leverage",
] as const;
export type ManagerialStatementAnalysisDriver = (typeof managerialStatementAnalysisDrivers)[number];

/** F1 and F2, the three effects and their total, all exact fractions of ROE. */
export interface ManagerialStatementAnalysisSubstitution {
  readonly afterOperating: Ratio;
  readonly afterInterestRate: Ratio;
  readonly effects: Readonly<Record<ManagerialStatementAnalysisDriver, Ratio>>;
  readonly total: Ratio;
}

/**
 * F1 = R₁ + (R₁ − i₀)L₀ = (P₁A₀ − I₀A₁) ÷ (A₁E₀); F2 = R₁ + (R₁ − i₁)L₀ =
 * (P₁D₁A₀ − I₁A₁D₀) ÷ (A₁D₁E₀); e1 = F1 − F0 = (P₁A₀ − P₀A₁) ÷ (A₁E₀);
 * e2 = F2 − F1 = −(I₁D₀ − I₀D₁) ÷ (D₁E₀); e3 = ROE₁ − F2 = s₁(L₁ − L₀) =
 * (P₁D₁ − I₁A₁)(D₁E₀ − D₀E₁) ÷ (A₁D₁E₁E₀); total = ROE₁ − ROE₀ = (N₁E₀ − N₀E₁) ÷ (E₁E₀),
 * which equals e1 + e2 + e3 exactly.
 */
export function managerialStatementAnalysisSubstitution(
  units: ManagerialStatementAnalysisUnits,
): ManagerialStatementAnalysisSubstitution {
  const at = (which: ManagerialStatementAnalysisYear) => {
    const y = units[which];
    const E = y.netOperatingAssets - y.netDebt;
    return { ...y, E, N: y.operatingProfit - y.interest };
  };
  const p = at("prior");
  const c = at("current");
  return {
    afterOperating: ratio(
      c.operatingProfit * p.netOperatingAssets - p.interest * c.netOperatingAssets,
      c.netOperatingAssets * p.E,
    ),
    afterInterestRate: ratio(
      c.operatingProfit * c.netDebt * p.netOperatingAssets -
        c.interest * c.netOperatingAssets * p.netDebt,
      c.netOperatingAssets * c.netDebt * p.E,
    ),
    effects: {
      operating: ratio(
        c.operatingProfit * p.netOperatingAssets - p.operatingProfit * c.netOperatingAssets,
        c.netOperatingAssets * p.E,
      ),
      interestRate: ratio(p.interest * c.netDebt - c.interest * p.netDebt, c.netDebt * p.E),
      leverage: ratio(
        (c.operatingProfit * c.netDebt - c.interest * c.netOperatingAssets) *
          (c.netDebt * p.E - p.netDebt * c.E),
        c.netOperatingAssets * c.netDebt * c.E * p.E,
      ),
    },
    total: ratio(c.N * p.E - p.N * c.E, c.E * p.E),
  };
}
