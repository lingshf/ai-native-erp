import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-49 (D1142 ③): MA-20's arithmetic in whole numbers and whole cents (BigInt: case 8's
// 2DK passes 2⁵³). Q*² = 2DK / H is kept as that fraction; Q is the cheaper of ⌊Q*⌋ and ⌊Q*⌋ + 1
// by the exact annual cost, the smaller on a tie. The ordering and holding costs are rounded
// apiece for display only; the total rounds their exact sum once, so a custom quantity never
// costs less than Q once rounded.

/** The input as whole numbers; the two costs in cents. */
export interface EconomicOrderQuantityBasis {
  readonly demand: bigint;
  readonly orderCost: bigint;
  readonly holdingCost: bigint;
  readonly workingDays: bigint;
  readonly leadDays: bigint;
  readonly safetyStock: bigint;
  readonly customQuantity: bigint | undefined;
}

/** A custom order size's annual costs and what it costs more than Q, all decimal strings. */
export interface EconomicOrderQuantityCustom {
  readonly orderingCost: string;
  readonly holdingCost: string;
  readonly total: string;
  readonly extra: string;
}

/** What the page shows; quantities are whole-number strings, the rest two-place decimals. */
export interface EconomicOrderQuantityFigures {
  readonly status: "ok";
  /** Q* = √(2DK / H) to two places, for explanation only. */
  readonly star: string;
  /** The whole quantities compared: ⌊Q*⌋ and ⌊Q*⌋ + 1, or only Q when no comparison is needed. */
  readonly candidates: readonly string[];
  readonly quantity: string;
  /** D / Q, the orders a year. */
  readonly orders: string;
  readonly orderingCost: string;
  readonly holdingCost: string;
  readonly safetyStockCost: string;
  readonly total: string;
  /** D × L / W, the demand during the lead time. */
  readonly leadDemand: string;
  readonly reorderPoint: string;
  readonly custom?: EconomicOrderQuantityCustom;
}

/** The exact facts behind the claims (D1142 ⑤); never sent to the model. */
export interface EconomicOrderQuantityFacts {
  /** 2DK < H: the formula gives less than one unit. */
  readonly belowOne: boolean;
  /** Q* is not a whole number, so two whole quantities are compared. */
  readonly starFractional: boolean;
  /** The two whole quantities cost exactly the same: 2DK = lo × (lo + 1) × H. */
  readonly candidateTie: boolean;
  /** Ordering and holding costs are exactly equal at Q: 2DK = Q² × H. */
  readonly costsBalanced: boolean;
  readonly hasSafetyStock: boolean;
  /** D × L is not a multiple of W, so the lead-time demand is rounded up. */
  readonly leadDemandRoundedUp: boolean;
  readonly customComparison: "none" | "equal" | "same" | "more";
}

/** ⌊√n⌋ for n ≥ 0 by Newton's method on whole numbers. */
export function integerSquareRoot(n: bigint): bigint {
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
}

const money = (cents: bigint) => fixed(cents, 2);
/** `numerator / denominator` to two places, rounded half away from zero. */
const twoPlaces = (numerator: bigint, denominator: bigint) =>
  fixed(roundedUnits(numerator * 100n, denominator), 2);

/** One order size's annual costs in cents: each part rounded apiece, the sum rounded once. */
function costsAt(basis: EconomicOrderQuantityBasis, quantity: bigint) {
  const { demand, orderCost, holdingCost, safetyStock } = basis;
  const twiceOrdering = 2n * demand * orderCost;
  const turnover = roundedUnits(twiceOrdering + quantity * quantity * holdingCost, 2n * quantity);
  return {
    ordering: roundedUnits(demand * orderCost, quantity),
    holding: roundedUnits(quantity * holdingCost, 2n),
    total: turnover + safetyStock * holdingCost,
  };
}

/**
 * True when `a` costs exactly less than `b` a year: tc(Q) = (2DK + Q²H) / 2Q, compared by
 * cross-multiplying so nothing is rounded.
 */
function cheaper(basis: EconomicOrderQuantityBasis, a: bigint, b: bigint): boolean {
  const twiceOrdering = 2n * basis.demand * basis.orderCost;
  const cost = (q: bigint) => twiceOrdering + q * q * basis.holdingCost;
  return cost(a) * b < cost(b) * a;
}

/**
 * Q and the facts about how it was chosen. One square root, of Q*² scaled by 10⁶: its thousandths
 * give Q* to two places and, divided by 1,000, ⌊Q*⌋ (⌊⌊1000√x⌋ / 1000⌋ = ⌊√x⌋).
 */
function chooseQuantity(basis: EconomicOrderQuantityBasis) {
  const twiceOrdering = 2n * basis.demand * basis.orderCost;
  const { holdingCost } = basis;
  const thousandths = integerSquareRoot((twiceOrdering * 1_000_000n) / holdingCost);
  const lower = thousandths / 1000n;
  const belowOne = twiceOrdering < holdingCost;
  const starFractional = !belowOne && lower * lower * holdingCost !== twiceOrdering;
  const upper = lower + 1n;
  const quantity = belowOne ? 1n : starFractional && cheaper(basis, upper, lower) ? upper : lower;
  return {
    quantity,
    candidates: starFractional ? [lower, upper] : [quantity],
    star: fixed((thousandths + 5n) / 10n, 2),
    belowOne,
    starFractional,
    candidateTie: starFractional && twiceOrdering === lower * upper * holdingCost,
    costsBalanced: twiceOrdering === quantity * quantity * holdingCost,
  };
}

/** The custom quantity's costs and the comparison with Q, or none without one. */
function customAt(basis: EconomicOrderQuantityBasis, quantity: bigint, total: bigint) {
  const custom = basis.customQuantity;
  if (custom === undefined) return { comparison: "none" as const };
  const costs = costsAt(basis, custom);
  const extra = costs.total - total;
  const comparison = custom === quantity ? "equal" : extra === 0n ? "same" : "more";
  const figures: EconomicOrderQuantityCustom = {
    orderingCost: money(costs.ordering),
    holdingCost: money(costs.holding),
    total: money(costs.total),
    extra: money(extra),
  };
  return { comparison, figures } as const;
}

/** MA-20's figures and facts from well-formed input. */
export function economicOrderQuantityShown(basis: EconomicOrderQuantityBasis): {
  result: EconomicOrderQuantityFigures;
  facts: EconomicOrderQuantityFacts;
} {
  const { demand, workingDays, leadDays, safetyStock, holdingCost } = basis;
  const { quantity, candidates, star, ...chosen } = chooseQuantity(basis);
  const costs = costsAt(basis, quantity);
  const custom = customAt(basis, quantity, costs.total);
  const leadNumerator = demand * leadDays;
  const result: EconomicOrderQuantityFigures = {
    status: "ok",
    star,
    candidates: candidates.map(String),
    quantity: String(quantity),
    orders: twoPlaces(demand, quantity),
    orderingCost: money(costs.ordering),
    holdingCost: money(costs.holding),
    safetyStockCost: money(safetyStock * holdingCost),
    total: money(costs.total),
    leadDemand: twoPlaces(leadNumerator, workingDays),
    reorderPoint: String((leadNumerator + workingDays - 1n) / workingDays + safetyStock),
    ...(custom.figures && { custom: custom.figures }),
  };
  const facts: EconomicOrderQuantityFacts = {
    ...chosen,
    hasSafetyStock: safetyStock > 0n,
    leadDemandRoundedUp: leadNumerator % workingDays !== 0n,
    customComparison: custom.comparison,
  };
  return { result, facts };
}
