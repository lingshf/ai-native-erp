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

/**
 * MA-1 (FAMA §4): unit contribution, contribution ratio, break-even, target volume, profit at the
 * actual volume, margin of safety, operating leverage and each factor's +10% sensitivity. A
 * contribution margin ≤ 0 has no break-even point.
 */
export function calculateCvp(input: CvpInputs): CvpResult {
  const malformed = cvpInputIssues(input);
  if (malformed.length) return { status: "invalid", issues: malformed };
  const [p, v, f, t, q] = cvpInputKeys.map((key) => micros(input[key])) as [
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
  ];
  const c = p - v;
  if (c <= 0n)
    return {
      status: "invalid",
      issues: [{ path: ["unitVariableCost"], code: "contribution_not_positive" }],
    };
  const s2 = SCALE * SCALE;
  const contribution = q * c;
  const profit = contribution - f * SCALE;
  const positive = profit > 0n;
  const deltas: Record<CvpFactor, bigint> = {
    price: q * p,
    unitVariableCost: -q * v,
    fixedCost: -f * SCALE,
    actualVolume: contribution,
  };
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
