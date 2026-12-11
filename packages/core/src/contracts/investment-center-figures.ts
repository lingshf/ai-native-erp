import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { InvestmentCenterInputs } from "./investment-center.ts";

// FAMA-26 (D1007): MA-13's exact layer. Money is in cents and the required rate in hundredths of a
// percent, both whole numbers; every value is a fraction of two BigInts and every decision compares
// fractions exactly. Only the shown layer rounds, each value on its own (half away from zero).

/** An exact fraction; the denominator is always positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}
const ratio = (n: bigint, d: bigint): Ratio => ({ n, d });

/** A well-formed amount of at most two places, possibly signed, as whole hundredths. */
function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const units = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -units : units;
}

/** Cents of money: whole hundredths of a percent over 10,000 turn a base into a return. */
const RATE_SCALE = 10000n;
const returnOn = (assets: bigint, rate: bigint) => ratio(assets * rate, RATE_SCALE);
const incomeLess = (income: bigint, required: Ratio) =>
  ratio(income * required.d - required.n, required.d);
const minus = (a: Ratio, b: Ratio) => ratio(a.n * b.d - b.n * a.d, a.d * b.d);

/** A centre's (or the project's) return on investment, required return and residual income. */
export interface ExactReturns {
  readonly roi: Ratio;
  readonly requiredReturn: Ratio;
  readonly residualIncome: Ratio;
}
function returnsOf(income: bigint, assets: bigint, rate: bigint): ExactReturns {
  const requiredReturn = returnOn(assets, rate);
  return {
    roi: ratio(income, assets),
    requiredReturn,
    residualIncome: incomeLess(income, requiredReturn),
  };
}

export interface ExactInvestmentCenter {
  readonly current: ExactReturns & { readonly margin: Ratio; readonly turnover: Ratio };
  readonly project: ExactReturns | null;
  readonly after:
    | (ExactReturns & {
        readonly operatingIncome: bigint;
        readonly averageAssets: bigint;
        readonly roiChange: Ratio;
        readonly residualIncomeChange: Ratio;
      })
    | null;
}

/** The exact figures of well-formed inputs; the project is present only when both fields are. */
export function exactInvestmentCenter(inputs: InvestmentCenterInputs): ExactInvestmentCenter {
  const sales = hundredths(inputs.sales);
  const income = hundredths(inputs.operatingIncome);
  const assets = hundredths(inputs.averageAssets);
  const rate = hundredths(inputs.requiredRate);
  const current = {
    margin: ratio(income, sales),
    turnover: ratio(sales, assets),
    ...returnsOf(income, assets, rate),
  };
  if (inputs.projectInvestment === "" || inputs.projectIncome === "")
    return { current, project: null, after: null };
  const investment = hundredths(inputs.projectInvestment);
  const projectIncome = hundredths(inputs.projectIncome);
  const operatingIncome = income + projectIncome;
  const averageAssets = assets + investment;
  const accepted = returnsOf(operatingIncome, averageAssets, rate);
  return {
    current,
    project: returnsOf(projectIncome, investment, rate),
    after: {
      operatingIncome,
      averageAssets,
      ...accepted,
      roiChange: minus(accepted.roi, current.roi),
      residualIncomeChange: minus(accepted.residualIncome, current.residualIncome),
    },
  };
}

/** `a ≥ b`, compared by cross-multiplying; both denominators are positive. */
export const atLeast = (a: Ratio, b: Ratio) => a.n * b.d >= b.n * a.d;

type Verdict = "accept" | "reject";
export interface InvestmentCenterDecision {
  readonly byRoi: Verdict;
  readonly byResidualIncome: Verdict;
  readonly goalConflict: boolean;
}
/** By ROI: accept when the ROI after is at least the ROI now. By RI: when the project's RI ≥ 0. */
function decide({
  current,
  project,
  after,
}: ExactInvestmentCenter): InvestmentCenterDecision | null {
  if (!project || !after) return null;
  const byRoi: Verdict = atLeast(after.roi, current.roi) ? "accept" : "reject";
  const byResidualIncome: Verdict = project.residualIncome.n >= 0n ? "accept" : "reject";
  return { byRoi, byResidualIncome, goalConflict: byRoi !== byResidualIncome };
}

/** Cents as money with two places; a percentage with two places; a plain ratio with two places. */
const money = ({ n, d }: Ratio) => fixed(roundedUnits(n, d), 2);
const percent = ({ n, d }: Ratio) => fixed(roundedUnits(n * 10000n, d), 2);
const times = ({ n, d }: Ratio) => fixed(roundedUnits(n * 100n, d), 2);
const returnsShown = (returns: ExactReturns) => ({
  roi: percent(returns.roi),
  requiredReturn: money(returns.requiredReturn),
  residualIncome: money(returns.residualIncome),
});

/** Keys and order as D1007's result JSON; every value rounds from its own exact value. */
export interface InvestmentCenterFigures {
  /** Never present: D1007's valid result has no status key, but the union still narrows on it. */
  readonly status?: never;
  readonly current: {
    readonly margin: string;
    readonly turnover: string;
    readonly roi: string;
    readonly requiredReturn: string;
    readonly residualIncome: string;
  };
  readonly project: {
    readonly roi: string;
    readonly requiredReturn: string;
    readonly residualIncome: string;
  } | null;
  readonly after: {
    readonly operatingIncome: string;
    readonly averageAssets: string;
    readonly roi: string;
    readonly requiredReturn: string;
    readonly residualIncome: string;
    readonly roiChange: string;
    readonly residualIncomeChange: string;
  } | null;
  readonly decision: InvestmentCenterDecision | null;
}

export function investmentCenterFigures(inputs: InvestmentCenterInputs): InvestmentCenterFigures {
  const exact = exactInvestmentCenter(inputs);
  const { current, project, after } = exact;
  return {
    current: {
      margin: percent(current.margin),
      turnover: times(current.turnover),
      ...returnsShown(current),
    },
    project: project && returnsShown(project),
    after: after && {
      operatingIncome: fixed(after.operatingIncome, 2),
      averageAssets: fixed(after.averageAssets, 2),
      ...returnsShown(after),
      roiChange: percent(after.roiChange),
      residualIncomeChange: money(after.residualIncomeChange),
    },
    decision: decide(exact),
  };
}

/**
 * AUDIT-08 (D1158 ⑥): the one place MA-13's break-even claim is decided, on the exact layer —
 * never on the shown `residualIncome`, which rounds a fraction of a cent to 0.00.
 * - `projectBreaksEven` (a project whose exact residual income is 0) → page title
 *   `center.measuresDisagree` (else `center.conflict`) and sentence `conflictEven` (else
 *   `conflictGain`); ✦ demo forward conflict "not goal incongruence" (else "goal incongruence").
 * The outbound text does not read it. The inputs must already have passed `investmentCenterIssues`.
 */
export interface InvestmentCenterClaims {
  readonly projectBreaksEven: boolean;
}

export function investmentCenterClaims(inputs: InvestmentCenterInputs): InvestmentCenterClaims {
  const { project } = exactInvestmentCenter(inputs);
  return { projectBreaksEven: project !== null && project.residualIncome.n === 0n };
}
