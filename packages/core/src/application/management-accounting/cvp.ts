// FAMA-03 (D844): cost-volume-profit, computed exactly. Inputs are decimal strings with up to six
// places; every figure is a ratio of BigInts rounded once, half away from zero, to two places.
import { quantityMicros as micros } from "@erp/core/domain";

export interface CvpInputs {
  readonly price: string;
  readonly unitVariableCost: string;
  readonly fixedCost: string;
  readonly targetProfit: string;
  readonly actualVolume: string;
}
export type CvpFactor = "price" | "unitVariableCost" | "fixedCost" | "actualVolume";
export interface CvpIssue {
  readonly path: readonly (string | number)[];
  readonly code: string;
}
export interface CvpFigures {
  readonly status: "result";
  readonly unitContribution: string;
  /** Percent of the price. */
  readonly contributionRatio: string;
  readonly breakEvenVolume: string;
  readonly breakEvenSales: string;
  readonly targetVolume: string;
  readonly targetSales: string;
  readonly actualSales: string;
  readonly actualContribution: string;
  readonly actualProfit: string;
  readonly marginOfSafety: {
    readonly volume: string;
    readonly sales: string;
    /** Percent of the actual volume; null at zero volume. */
    readonly ratio: string | null;
  };
  /** Null unless the profit is positive. */
  readonly operatingLeverage: string | null;
  /** Profit after a +10% change of one factor; coefficient = profit change % / 10%. */
  readonly sensitivity: readonly {
    readonly factor: CvpFactor;
    readonly profit: string;
    readonly coefficient: string | null;
  }[];
}
export type CvpResult =
  | CvpFigures
  | { readonly status: "invalid"; readonly issues: readonly CvpIssue[] };

const SCALE = 1_000_000n;
const INPUT = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u;
export const cvpInputKeys = [
  "price",
  "unitVariableCost",
  "fixedCost",
  "targetProfit",
  "actualVolume",
] as const satisfies readonly (keyof CvpInputs)[];

/** `numerator / denominator` rounded half away from zero to `places` decimals (default two). */
export function decimalRatio(numerator: bigint, denominator: bigint, places = 2): string {
  if (denominator === 0n) throw new RangeError("denominator");
  const unit = 10n ** BigInt(places);
  const negative = numerator !== 0n && numerator < 0n !== denominator < 0n;
  const n = (numerator < 0n ? -numerator : numerator) * unit;
  const d = denominator < 0n ? -denominator : denominator;
  const units = (n * 2n + d) / (d * 2n);
  const fraction = places ? `.${String(units % unit).padStart(places, "0")}` : "";
  const text = `${units / unit}${fraction}`;
  return negative && units !== 0n ? `-${text}` : text;
}

/** The malformed fields of a request, each as one issue. */
export function cvpInputIssues(input: Partial<Record<keyof CvpInputs, unknown>>): CvpIssue[] {
  return cvpInputKeys
    .filter((key) => {
      const value = input[key];
      return typeof value !== "string" || !INPUT.test(value);
    })
    .map((key) => ({ path: [key], code: "invalid_decimal" }));
}

/** The well-formed inputs as micros, in `cvpInputKeys` order: p, v, f, t, q. */
const inputMicros = (input: CvpInputs) =>
  cvpInputKeys.map((key) => micros(input[key])) as [bigint, bigint, bigint, bigint, bigint];

const absolute = (value: bigint) => (value < 0n ? -value : value);

/**
 * The exact contribution and profit at the actual volume, and each factor's profit change for a
 * +10% change ×10, all in micros²; the order of `deltas` is the order of `sensitivity`.
 */
function profitChanges(p: bigint, v: bigint, f: bigint, q: bigint) {
  const contribution = q * (p - v);
  const profit = contribution - f * SCALE;
  const deltas: Record<CvpFactor, bigint> = {
    price: q * p,
    unitVariableCost: -q * v,
    fixedCost: -f * SCALE,
    actualVolume: contribution,
  };
  return { contribution, profit, deltas };
}

/**
 * AUDIT-07 (D1157) MA1-1: the factors whose +10% change moves profit most, by the exact profit
 * change (never the rounded `coefficient`), every one of a tie in `sensitivity` order. Empty
 * when the result is invalid or profit is not above 0, where there is no ranking.
 */
export function cvpMostSensitive(input: CvpInputs): readonly CvpFactor[] {
  if (cvpInputIssues(input).length) return [];
  const [p, v, f, , q] = inputMicros(input);
  if (p <= v) return [];
  const { profit, deltas } = profitChanges(p, v, f, q);
  if (profit <= 0n) return [];
  const factors = Object.keys(deltas) as CvpFactor[];
  const largest = factors.reduce((max, factor) => {
    const size = absolute(deltas[factor]);
    return size > max ? size : max;
  }, 0n);
  return factors.filter((factor) => absolute(deltas[factor]) === largest);
}

/**
 * MA-1 (FAMA §4): unit contribution, contribution ratio, break-even, target volume, profit at the
 * actual volume, margin of safety, operating leverage and each factor's +10% sensitivity. A
 * contribution margin ≤ 0 has no break-even point.
 */
export function calculateCvp(input: CvpInputs): CvpResult {
  const malformed = cvpInputIssues(input);
  if (malformed.length) return { status: "invalid", issues: malformed };
  const [p, v, f, t, q] = inputMicros(input);
  const c = p - v;
  if (c <= 0n)
    return {
      status: "invalid",
      issues: [{ path: ["unitVariableCost"], code: "contribution_not_positive" }],
    };
  const s2 = SCALE * SCALE;
  const { contribution, profit, deltas } = profitChanges(p, v, f, q);
  const positive = profit > 0n;
  return {
    status: "result",
    unitContribution: decimalRatio(c, SCALE),
    contributionRatio: decimalRatio(c * 100n, p),
    breakEvenVolume: decimalRatio(f, c),
    breakEvenSales: decimalRatio(f * p, c * SCALE),
    targetVolume: decimalRatio(f + t, c),
    targetSales: decimalRatio((f + t) * p, c * SCALE),
    actualSales: decimalRatio(q * p, s2),
    actualContribution: decimalRatio(contribution, s2),
    actualProfit: decimalRatio(profit, s2),
    marginOfSafety: {
      volume: decimalRatio(profit, SCALE * c),
      sales: decimalRatio(profit * p, s2 * c),
      ratio: q === 0n ? null : decimalRatio(profit * 100n, contribution),
    },
    operatingLeverage: positive ? decimalRatio(contribution, profit) : null,
    sensitivity: (Object.keys(deltas) as CvpFactor[]).map((factor) => ({
      factor,
      profit: decimalRatio(profit * 10n + deltas[factor], s2 * 10n),
      coefficient: positive ? decimalRatio(deltas[factor], profit) : null,
    })),
  };
}
