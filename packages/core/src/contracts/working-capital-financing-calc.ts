import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type WorkingCapitalFinancingClaims,
  workingCapitalFinancingClaims,
} from "./working-capital-financing-claims.ts";
import type { WorkingCapitalFinancingUnits } from "./working-capital-financing-fields.ts";

// FAMA-91 (D1341): the two whole-set rules, judged in order once the six fields are valid, and
// every shown figure. Amounts are sums and differences of cents, never rounded; each ratio is
// rounded once from its exact value to 0.01, half away from zero (roundedUnits).

/** The two whole-set rules, judged in this order; the first broken one blocks. */
export const workingCapitalFinancingRuleCodes = [
  "long_term_assets_not_covered",
  "ratio_over_hundred",
] as const;
export type WorkingCapitalFinancingRuleCode = (typeof workingCapitalFinancingRuleCodes)[number];
/** A whole-set rule is broken: its issue, without a field. */
export interface WorkingCapitalFinancingInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: WorkingCapitalFinancingRuleCode;
  }[];
}

/** Rule 2's bound on the trough ratio. */
const RATIO_LIMIT = 100n;
const HUNDREDTHS = 100n;

/** The two points of the year, in the order the table shows them. */
export const workingCapitalFinancingPoints = ["trough", "peak"] as const;
export type WorkingCapitalFinancingPoint = (typeof workingCapitalFinancingPoints)[number];

/** One point's five shown values, as decimal strings with two places. */
export interface WorkingCapitalFinancingPointFigures {
  readonly operatingCurrentAssets: string;
  readonly totalAssets: string;
  readonly temporaryDebt: string;
  readonly idleFunds: string;
  readonly ratio: string;
}
/** Every shown figure as a decimal string, and the claims. */
export interface WorkingCapitalFinancingFigures {
  readonly status: "calculated";
  readonly longTermSources: string;
  readonly trough: WorkingCapitalFinancingPointFigures;
  readonly peak: WorkingCapitalFinancingPointFigures;
  readonly claims: WorkingCapitalFinancingClaims;
}

/** Long-term sources: equity, long-term debt and spontaneous current liabilities. */
const longTermSources = (units: WorkingCapitalFinancingUnits) =>
  units.equity + units.longTermDebt + units.operatingCurrentLiabilities;

/** The first whole-set rule the input breaks, or undefined. */
export function workingCapitalFinancingRule(
  units: WorkingCapitalFinancingUnits,
): WorkingCapitalFinancingRuleCode | undefined {
  const freeSources = longTermSources(units) - units.longTermAssets;
  if (freeSources < 0n) return "long_term_assets_not_covered";
  if (freeSources > RATIO_LIMIT * units.stableCurrentAssets) return "ratio_over_hundred";
  return undefined;
}

/** One point in cents: its operating current assets, total assets, temporary debt, idle funds. */
function pointUnits(units: WorkingCapitalFinancingUnits, operatingCurrentAssets: bigint) {
  const sources = longTermSources(units);
  const totalAssets = units.longTermAssets + operatingCurrentAssets;
  const gap = totalAssets - sources;
  return {
    operatingCurrentAssets,
    totalAssets,
    temporaryDebt: gap > 0n ? gap : 0n,
    idleFunds: gap < 0n ? -gap : 0n,
  };
}

/** One point's shown values: the amounts as they are, the ratio rounded once. */
function pointFigures(
  point: ReturnType<typeof pointUnits>,
  freeSources: bigint,
): WorkingCapitalFinancingPointFigures {
  const ratio = roundedUnits(freeSources * HUNDREDTHS, point.operatingCurrentAssets);
  return {
    operatingCurrentAssets: fixed(point.operatingCurrentAssets, 2),
    totalAssets: fixed(point.totalAssets, 2),
    temporaryDebt: fixed(point.temporaryDebt, 2),
    idleFunds: fixed(point.idleFunds, 2),
    ratio: fixed(ratio, 2),
  };
}

/** MA-42's shown figures and claims from valid input, or the first whole-set rule it breaks. */
export function workingCapitalFinancingFigures(
  units: WorkingCapitalFinancingUnits,
): WorkingCapitalFinancingFigures | WorkingCapitalFinancingInvalid {
  const rule = workingCapitalFinancingRule(units);
  if (rule) return { status: "invalid", issues: [{ path: [], code: rule }] };
  const sources = longTermSources(units);
  const freeSources = sources - units.longTermAssets;
  const trough = pointUnits(units, units.stableCurrentAssets);
  const peak = pointUnits(units, units.stableCurrentAssets + units.volatileCurrentAssets);
  return {
    status: "calculated",
    longTermSources: fixed(sources, 2),
    trough: pointFigures(trough, freeSources),
    peak: pointFigures(peak, freeSources),
    claims: workingCapitalFinancingClaims({
      freeSources,
      stableCurrentAssets: units.stableCurrentAssets,
      peakTemporaryDebt: peak.temporaryDebt,
    }),
  };
}
