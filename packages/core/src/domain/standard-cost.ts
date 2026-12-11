import { DomainError } from "./index.ts";

/** FAMA-07 (D863): a rejected variance calculation; HTTP names it `api.error.variance.<rule>`. */
export interface VarianceIssue {
  readonly scope: "variance";
  readonly path: string;
  readonly rule: VarianceRule;
}
export type VarianceRule =
  | "units_not_positive"
  | "input_not_positive"
  | "too_many_decimals"
  | "input_too_large"
  | "amount_too_large"
  | "rounds_to_zero"
  | "duplicate_account";

/** The standard cost card (per unit) and the month's actual usage and prices. */
export const standardCostInputKeys = [
  "units",
  "standardQuantity",
  "standardPrice",
  "actualQuantity",
  "actualPrice",
  "standardHours",
  "standardRate",
  "actualHours",
  "actualRate",
] as const;
export type StandardCostInputs = Readonly<Record<(typeof standardCostInputKeys)[number], string>>;
export const varianceKinds = [
  "materialsPrice",
  "materialsQuantity",
  "labourRate",
  "labourEfficiency",
] as const;
export type VarianceKind = (typeof varianceKinds)[number];
/** The seven accounts of the variance entry, in the order its lines are written. */
export const varianceRoles = ["productionCost", ...varianceKinds, "materials", "wages"] as const;
export type VarianceRole = (typeof varianceRoles)[number];
export type VarianceVerdict = "favourable" | "unfavourable" | "even";

/** Amounts in minor units of the company currency. */
export interface StandardCostVariances {
  readonly standard: { readonly materials: bigint; readonly labour: bigint };
  readonly actual: { readonly materials: bigint; readonly labour: bigint };
  readonly variances: Readonly<Record<VarianceKind, bigint>>;
}
export interface VarianceLine {
  readonly role: VarianceRole;
  readonly debit: bigint;
  readonly credit: bigint;
}

const INPUT_SCALE = 4;
const INPUT_UNIT = 10n ** BigInt(INPUT_SCALE);
const INPUT_LIMIT = 1_000_000_000n * INPUT_UNIT;
const UNITS_LIMIT = 1_000_000n;
const SAFE = BigInt(Number.MAX_SAFE_INTEGER);

export function varianceError(path: string, rule: VarianceRule): never {
  throw new DomainError("INVALID_INPUT", { scope: "variance", path, rule });
}

function checkedUnits(value: string): bigint {
  if (!/^[1-9]\d*$/u.test(value)) varianceError("inputs.units", "units_not_positive");
  const units = BigInt(value);
  if (units > UNITS_LIMIT) varianceError("inputs.units", "input_too_large");
  return units;
}

/** A quantity or price: > 0, at most four places, at most 1,000,000,000; in ten-thousandths. */
function checkedInput(key: string, value: string): bigint {
  const path = `inputs.${key}`;
  const match = /^(-?)(\d+)(?:\.(\d+))?$/u.exec(value);
  if (!match || match[1]) return varianceError(path, "input_not_positive");
  const [, , whole = "0", fraction = ""] = match;
  if (fraction.length > INPUT_SCALE) varianceError(path, "too_many_decimals");
  const fixed = BigInt(whole) * INPUT_UNIT + BigInt(fraction.padEnd(INPUT_SCALE, "0"));
  if (fixed === 0n) varianceError(path, "input_not_positive");
  if (fixed > INPUT_LIMIT) varianceError(path, "input_too_large");
  return fixed;
}

/** A product of two ten-thousandths to `scale` places, half away from zero. */
function rounded(product: bigint, scale: number): bigint {
  const divisor = 10n ** BigInt(INPUT_SCALE * 2 - scale);
  const magnitude = product < 0n ? -product : product;
  const units = (magnitude + divisor / 2n) / divisor;
  return product < 0n ? -units : units;
}

/**
 * One cost element: actual and standard cost are rounded on their own, the usage variance is
 * rounded at the standard price, and the price variance takes the rest, so the entry balances.
 */
function element(
  units: bigint,
  card: { usage: bigint; price: bigint },
  actual: { usage: bigint; price: bigint },
  scale: number,
) {
  const standardUsage = units * card.usage;
  const actualCost = rounded(actual.usage * actual.price, scale);
  const standardCost = rounded(standardUsage * card.price, scale);
  const usageVariance = rounded((actual.usage - standardUsage) * card.price, scale);
  return {
    actual: actualCost,
    standard: standardCost,
    usage: usageVariance,
    price: actualCost - standardCost - usageVariance,
  };
}

/** The units and both cost elements' card and actual (usage, price), checked, in ten-thousandths. */
function checkedElements(inputs: StandardCostInputs) {
  const units = checkedUnits(inputs.units);
  const value = (key: Exclude<keyof StandardCostInputs, "units">) => checkedInput(key, inputs[key]);
  return {
    units,
    materials: {
      card: { usage: value("standardQuantity"), price: value("standardPrice") },
      actual: { usage: value("actualQuantity"), price: value("actualPrice") },
    },
    labour: {
      card: { usage: value("standardHours"), price: value("standardRate") },
      actual: { usage: value("actualHours"), price: value("actualRate") },
    },
  };
}

/** D863: the four standard cost variances; positive is unfavourable, negative favourable. */
export function standardCostVariances(
  inputs: StandardCostInputs,
  scale: number,
): StandardCostVariances {
  const { units, materials: m, labour: l } = checkedElements(inputs);
  const materials = element(units, m.card, m.actual, scale);
  const labour = element(units, l.card, l.actual, scale);
  return {
    standard: { materials: materials.standard, labour: labour.standard },
    actual: { materials: materials.actual, labour: labour.actual },
    variances: {
      materialsPrice: materials.price,
      materialsQuantity: materials.usage,
      labourRate: labour.price,
      labourEfficiency: labour.usage,
    },
  };
}

/**
 * The variance entry: Dr production cost at standard, unfavourable variances on the debit side and
 * favourable ones on the credit side, Cr materials and wages at actual. Zero lines are left out.
 */
export function varianceLines({ standard, actual, variances }: StandardCostVariances) {
  const signed = (role: VarianceRole, amount: bigint): VarianceLine =>
    amount < 0n ? { role, debit: 0n, credit: -amount } : { role, debit: amount, credit: 0n };
  const lines = [
    signed("productionCost", standard.materials + standard.labour),
    ...varianceKinds.map((kind) => signed(kind, variances[kind])),
    signed("materials", -actual.materials),
    signed("wages", -actual.labour),
  ];
  if (lines.some((line) => line.debit > SAFE || line.credit > SAFE))
    varianceError("inputs", "amount_too_large");
  const kept = lines.filter((line) => line.debit !== 0n || line.credit !== 0n);
  const standardTotal = standard.materials + standard.labour;
  if (!kept.length || standardTotal === 0n || actual.materials === 0n || actual.labour === 0n)
    varianceError("inputs", "rounds_to_zero");
  return kept;
}

/** A variance's direction and whether its shown amount's sign disagrees with it. */
export interface VarianceJudgement {
  readonly verdict: VarianceVerdict;
  readonly roundingNote: boolean;
}

const sign = (value: bigint) => (value > 0n ? 1 : value < 0n ? -1 : 0);
const verdictOf = (difference: bigint): VarianceVerdict =>
  difference === 0n ? "even" : difference > 0n ? "unfavourable" : "favourable";

/**
 * AUDIT-07 (D1157) MA2-1: the one place MA-2's verdicts are decided, on the exact, unrounded
 * textbook differences, never on the rounded amounts (which stay in the entry unchanged). Every
 * input is > 0, so each variance's sign is that of its bracket: price (AP − SP), rate (AR − SR),
 * quantity (AQ − units × SQ), efficiency (AH − units × SH). Positive is unfavourable.
 *
 * - `verdict` → the page's verdict cell, the demo's verdict word and the context's `verdict`.
 * - `roundingNote`: true when the sign (−, 0, +) of the shown amount in `shown` differs from the
 *   verdict → page key `variance.roundingNote`, demo "，按未舍入差异判定" / ", judged before
 *   rounding", and the instruction's "the shown amount is affected by rounding".
 */
export function standardCostVerdicts(
  inputs: StandardCostInputs,
  shown: StandardCostVariances["variances"],
): Readonly<Record<VarianceKind, VarianceJudgement>> {
  const { units, materials: m, labour: l } = checkedElements(inputs);
  const judged = (kind: VarianceKind, difference: bigint): VarianceJudgement => ({
    verdict: verdictOf(difference),
    roundingNote: sign(difference) !== sign(shown[kind]),
  });
  return {
    materialsPrice: judged("materialsPrice", m.actual.price - m.card.price),
    materialsQuantity: judged("materialsQuantity", m.actual.usage - units * m.card.usage),
    labourRate: judged("labourRate", l.actual.price - l.card.price),
    labourEfficiency: judged("labourEfficiency", l.actual.usage - units * l.card.usage),
  };
}

/** One variance as the page, the context and the demo show it: the rounded amount and its judgement. */
export interface ShownVariance extends VarianceJudgement {
  readonly kind: VarianceKind;
  readonly amount: string;
}

/** The four variances in `varianceKinds` order, each amount at `scale`, judged by `standardCostVerdicts`. */
export function shownVariances(
  inputs: StandardCostInputs,
  variances: StandardCostVariances["variances"],
  scale: number,
): ShownVariance[] {
  const judgements = standardCostVerdicts(inputs, variances);
  return varianceKinds.map((kind) => ({
    kind,
    amount: minorDecimal(variances[kind], scale),
    ...judgements[kind],
  }));
}

/** The seven accounts must be pairwise distinct; the later duplicate is named. */
export function checkedVarianceAccounts(accounts: Readonly<Record<VarianceRole, string>>) {
  const seen = new Set<string>();
  for (const role of varianceRoles) {
    if (seen.has(accounts[role])) varianceError(`accounts.${role}`, "duplicate_account");
    seen.add(accounts[role]);
  }
}

/** Minor units as a decimal string with exactly `scale` places. */
export function minorDecimal(value: bigint, scale: number): string {
  const magnitude = (value < 0n ? -value : value).toString().padStart(scale + 1, "0");
  const text = scale ? `${magnitude.slice(0, -scale)}.${magnitude.slice(-scale)}` : magnitude;
  return value < 0n ? `-${text}` : text;
}
