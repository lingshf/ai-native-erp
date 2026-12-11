import { fixed, roundedUnits } from "./exact-decimal.ts";
import { allocateByLargestRemainder } from "./revenue-recognition-calc.ts";

// FAMA-44 (D1130 ③④): MA-18's three joint cost allocations in whole cents (BigInt: case 7's
// sales values pass 2⁵³) and the shown layer. Every split is FAMA-41's largest remainder (LR),
// ties in input order, so each method's amounts add up to the joint cost. The further
// processing decision is the increment alone: it never reads the joint cost or an allocation.

export interface FurtherProcessingBasis {
  /** Cents. */
  readonly cost: bigint;
  /** Cents per unit after processing. */
  readonly finalPrice: bigint;
}
export interface JointProductBasis {
  /** Whole units at the split-off point. */
  readonly quantity: bigint;
  /** Cents per unit at the split-off point. */
  readonly splitPrice: bigint;
  readonly further: FurtherProcessingBasis | null;
}
export interface JointProductsBasis {
  readonly jointCost: bigint;
  readonly products: readonly JointProductBasis[];
}

export type ProcessingChoice = "process" | "sell" | "indifferent";

/** One product as numbered (J1…), without its name (D1130 ⑤). */
export interface JointProductFigures {
  readonly seq: number;
  readonly quantity: string;
  readonly splitPrice: string;
  readonly salesValue: string;
  readonly further: { readonly cost: string; readonly finalPrice: string } | null;
  readonly nrv: string;
}
export interface JointProductDecision {
  readonly seq: number;
  readonly increment: string;
  readonly choice: ProcessingChoice;
}
/** Each method's cost per unit, for display only; not part of the interpret context. */
export interface JointUnitCosts {
  readonly physical: readonly string[];
  readonly salesValue: readonly string[];
  readonly netRealisable: readonly string[];
}

export interface JointProductsFigures {
  readonly status: "ok";
  readonly jointCost: string;
  readonly products: readonly JointProductFigures[];
  readonly physical: readonly string[];
  readonly salesValue: readonly string[];
  readonly netRealisable: readonly string[];
  /** Whether two methods give every product the same amount. */
  readonly same: {
    readonly physicalSales: boolean;
    readonly salesNrv: boolean;
    readonly physicalNrv: boolean;
  };
  /** Only the products with further processing data, in input order. */
  readonly decisions: readonly JointProductDecision[];
  readonly unitCosts: JointUnitCosts;
}

const money = (cents: bigint) => fixed(cents, 2);
const moneys = (values: readonly bigint[]) => values.map(money);
const equal = (a: readonly bigint[], b: readonly bigint[]) => a.every((v, k) => v === b[k]);

const salesValueOf = (row: JointProductBasis) => row.quantity * row.splitPrice;
/** Net realisable value under the typed plan; the sales value when there is none. */
const nrvOf = (row: JointProductBasis) =>
  row.further ? row.quantity * row.further.finalPrice - row.further.cost : salesValueOf(row);

/** C shared by positive weights; a zero joint cost gives every product 0 without calling LR. */
const allocate = (jointCost: bigint, weights: readonly bigint[]) =>
  jointCost === 0n ? weights.map(() => 0n) : allocateByLargestRemainder(jointCost, weights);

const choiceOf = (increment: bigint): ProcessingChoice =>
  increment > 0n ? "process" : increment < 0n ? "sell" : "indifferent";

/** Δ = q × v − f − q × s for each product with further processing data. */
function decisionsOf(products: readonly JointProductBasis[]): JointProductDecision[] {
  return products.flatMap((row, i) => {
    if (!row.further) return [];
    const increment = nrvOf(row) - salesValueOf(row);
    return [{ seq: i + 1, increment: money(increment), choice: choiceOf(increment) }];
  });
}

function productFigures(row: JointProductBasis, i: number): JointProductFigures {
  return {
    seq: i + 1,
    quantity: `${row.quantity}`,
    splitPrice: money(row.splitPrice),
    salesValue: money(salesValueOf(row)),
    further: row.further
      ? { cost: money(row.further.cost), finalPrice: money(row.further.finalPrice) }
      : null,
    nrv: money(nrvOf(row)),
  };
}

const perUnit = (amounts: readonly bigint[], products: readonly JointProductBasis[]) =>
  amounts.map((amount, i) => money(roundedUnits(amount, products[i]?.quantity ?? 1n)));

/** MA-18's figures from valid cents and whole units. */
export function jointProductsShown(basis: JointProductsBasis): JointProductsFigures {
  const { jointCost, products } = basis;
  const physical = allocate(
    jointCost,
    products.map(({ quantity }) => quantity),
  );
  const sales = allocate(jointCost, products.map(salesValueOf));
  const nrv = allocate(jointCost, products.map(nrvOf));
  return {
    status: "ok",
    jointCost: money(jointCost),
    products: products.map(productFigures),
    physical: moneys(physical),
    salesValue: moneys(sales),
    netRealisable: moneys(nrv),
    same: {
      physicalSales: equal(physical, sales),
      salesNrv: equal(sales, nrv),
      physicalNrv: equal(physical, nrv),
    },
    decisions: decisionsOf(products),
    unitCosts: {
      physical: perUnit(physical, products),
      salesValue: perUnit(sales, products),
      netRealisable: perUnit(nrv, products),
    },
  };
}
