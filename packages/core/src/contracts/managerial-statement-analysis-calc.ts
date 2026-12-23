import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type ManagerialStatementAnalysisClaims,
  managerialStatementAnalysisClaims,
} from "./managerial-statement-analysis-claims.ts";
import {
  type ManagerialStatementAnalysisDriver,
  type ManagerialStatementAnalysisYearRatios,
  managerialStatementAnalysisRatios,
  managerialStatementAnalysisSubstitution,
  type Ratio,
} from "./managerial-statement-analysis-exact.ts";
import {
  type ManagerialStatementAnalysisUnits,
  type ManagerialStatementAnalysisYearUnits,
  managerialStatementAnalysisYears,
} from "./managerial-statement-analysis-fields.ts";

// FAMA-89 (D1337 ③④): the three whole-set rules, judged in order once the ten fields are valid,
// and every shown figure: amounts in cents, percentages to 0.01% and the turnover and leverage to
// 0.01, each rounded once from its exact value, half away from zero (roundedUnits).

/** The three whole-set rules, judged in this order; the first broken one blocks. */
export const managerialStatementAnalysisRuleCodes = [
  "equity_not_positive",
  "rate_over_hundred",
  "times_over_hundred",
] as const;
export type ManagerialStatementAnalysisRuleCode =
  (typeof managerialStatementAnalysisRuleCodes)[number];
/** A whole-set rule is broken: its issue, without a field. */
export interface ManagerialStatementAnalysisInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: ManagerialStatementAnalysisRuleCode;
  }[];
}

/** Rule 3's bound on the NOA turnover and the net financial leverage. */
const TIMES_LIMIT = 100n;

/** Rule 2 (a rate above 100%) is a part above its whole; rule 3 a multiple above 100. */
const brokenRules: Record<
  ManagerialStatementAnalysisRuleCode,
  (year: ManagerialStatementAnalysisYearUnits) => boolean
> = {
  equity_not_positive: (y) => y.netOperatingAssets <= y.netDebt,
  rate_over_hundred: (y) => y.operatingProfit > y.revenue || y.interest > y.netDebt,
  times_over_hundred: (y) =>
    y.revenue > TIMES_LIMIT * y.netOperatingAssets ||
    y.netDebt > TIMES_LIMIT * (y.netOperatingAssets - y.netDebt),
};

/** The first rule either year breaks, or undefined. */
export function managerialStatementAnalysisRule(
  units: ManagerialStatementAnalysisUnits,
): ManagerialStatementAnalysisRuleCode | undefined {
  return managerialStatementAnalysisRuleCodes.find((code) =>
    managerialStatementAnalysisYears.some((year) => brokenRules[code](units[year])),
  );
}

/** One year's ten shown values, as decimal strings with two places. */
export type ManagerialStatementAnalysisYearFigures = Readonly<
  Record<keyof ManagerialStatementAnalysisYearRatios, string>
>;
/** Every shown figure as a decimal string, and the claims. */
export interface ManagerialStatementAnalysisFigures {
  readonly status: "calculated";
  readonly prior: ManagerialStatementAnalysisYearFigures;
  readonly current: ManagerialStatementAnalysisYearFigures;
  /** F1 and F2, percentages. */
  readonly steps: { readonly afterOperating: string; readonly afterInterestRate: string };
  /** The three effects and the change in ROE, in percentage points. */
  readonly effects: Readonly<Record<ManagerialStatementAnalysisDriver | "total", string>>;
  readonly claims: ManagerialStatementAnalysisClaims;
}

const PERCENT = 10_000n;
const HUNDREDTHS = 100n;
const percent = ({ numerator, denominator }: Ratio) =>
  fixed(roundedUnits(numerator * PERCENT, denominator), 2);
const hundredths = ({ numerator, denominator }: Ratio) =>
  fixed(roundedUnits(numerator * HUNDREDTHS, denominator), 2);

function yearFigures(ratios: ManagerialStatementAnalysisYearRatios) {
  return {
    equity: fixed(ratios.equity, 2),
    netProfit: fixed(ratios.netProfit, 2),
    operatingMargin: percent(ratios.operatingMargin),
    turnover: hundredths(ratios.turnover),
    returnOnNetOperatingAssets: percent(ratios.returnOnNetOperatingAssets),
    interestRate: percent(ratios.interestRate),
    spread: percent(ratios.spread),
    leverage: hundredths(ratios.leverage),
    leverageContribution: percent(ratios.leverageContribution),
    returnOnEquity: percent(ratios.returnOnEquity),
  };
}

/** MA-41's shown figures and claims from valid input, or the first whole-set rule it breaks. */
export function managerialStatementAnalysisFigures(
  units: ManagerialStatementAnalysisUnits,
): ManagerialStatementAnalysisFigures | ManagerialStatementAnalysisInvalid {
  const rule = managerialStatementAnalysisRule(units);
  if (rule) return { status: "invalid", issues: [{ path: [], code: rule }] };
  const prior = managerialStatementAnalysisRatios(units.prior);
  const current = managerialStatementAnalysisRatios(units.current);
  const substitution = managerialStatementAnalysisSubstitution(units);
  const { effects } = substitution;
  return {
    status: "calculated",
    prior: yearFigures(prior),
    current: yearFigures(current),
    steps: {
      afterOperating: percent(substitution.afterOperating),
      afterInterestRate: percent(substitution.afterInterestRate),
    },
    effects: {
      operating: percent(effects.operating),
      interestRate: percent(effects.interestRate),
      leverage: percent(effects.leverage),
      total: percent(substitution.total),
    },
    claims: managerialStatementAnalysisClaims(current.spread, substitution),
  };
}
