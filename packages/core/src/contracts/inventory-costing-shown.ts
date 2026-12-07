import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { InventoryCostingInputs } from "./inventory-costing.ts";

// FAMA-20 (D958): the exact layer of FA-8 and the one rounding step of each shown figure. An
// average divides by a quantity, so the values are general fractions, kept in lowest terms. Each
// figure is rounded once from its exact value: a shown issue cost is not the shown unit cost times
// the quantity, and a shown cost of goods sold plus a shown ending inventory may miss the
// available cost by 0.01.

/** An exact value `n / d` with `d` positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
function ratio(n: bigint, d: bigint): Ratio {
  const common = gcd(n, d) || 1n;
  return { n: n / common, d: d / common };
}
const ZERO: Ratio = { n: 0n, d: 1n };
const plus = (a: Ratio, b: Ratio) => ratio(a.n * b.d + b.n * a.d, a.d * b.d);
const minus = (a: Ratio, b: Ratio) => plus(a, { n: -b.n, d: b.d });
const times = (a: Ratio, quantity: bigint) => ratio(a.n * quantity, a.d);
const per = (a: Ratio, quantity: bigint) => ratio(a.n, a.d * quantity);

/** A well-formed non-negative decimal string, exactly. */
function decimal(value: string): Ratio {
  const [integer = "0", fraction = ""] = value.split(".");
  return ratio(BigInt(integer + fraction), 10n ** BigInt(fraction.length));
}
/** Two places, rounded half away from zero, no separators. */
const money = (a: Ratio) => fixed(roundedUnits(a.n * 100n, a.d), 2);

interface Layer {
  quantity: bigint;
  readonly unitCost: Ratio;
}
export interface InventoryCostingExact {
  readonly availableQuantity: bigint;
  readonly availableCost: Ratio;
  readonly issuedQuantity: bigint;
  /** Each issue row's cost, in the order given. */
  readonly fifoIssues: readonly Ratio[];
  /** Available cost ÷ available quantity, for the whole month. */
  readonly weightedUnitCost: Ratio;
  /** Each issue row's unit cost at its point, and its cost. */
  readonly movingIssues: readonly { readonly unitCost: Ratio; readonly cost: Ratio }[];
}

/** First in, first out: an issue empties the oldest layers first. */
function fifoIssue(layers: Layer[], quantity: bigint): Ratio {
  let cost = ZERO;
  let left = quantity;
  while (left > 0n && layers[0]) {
    const layer = layers[0];
    const taken = layer.quantity < left ? layer.quantity : left;
    cost = plus(cost, times(layer.unitCost, taken));
    layer.quantity -= taken;
    left -= taken;
    if (layer.quantity === 0n) layers.shift();
  }
  return cost;
}

/** The exact figures of valid inputs (stock never short); nothing is rounded here (D904 ①). */
export function inventoryCostingExact(inputs: InventoryCostingInputs): InventoryCostingExact {
  const opening = {
    quantity: BigInt(inputs.openingQuantity),
    unitCost: decimal(inputs.openingUnitCost),
  };
  const layers: Layer[] = opening.quantity > 0n ? [{ ...opening }] : [];
  const fifoIssues: Ratio[] = [];
  const movingIssues: { unitCost: Ratio; cost: Ratio }[] = [];
  let available = { quantity: opening.quantity, cost: times(opening.unitCost, opening.quantity) };
  let stock = { ...available };
  for (const movement of inputs.movements) {
    const quantity = BigInt(movement.quantity);
    if (movement.kind === "purchase") {
      const cost = times(decimal(movement.unitCost), quantity);
      layers.push({ quantity, unitCost: decimal(movement.unitCost) });
      available = { quantity: available.quantity + quantity, cost: plus(available.cost, cost) };
      stock = { quantity: stock.quantity + quantity, cost: plus(stock.cost, cost) };
      continue;
    }
    fifoIssues.push(fifoIssue(layers, quantity));
    const unitCost = per(stock.cost, stock.quantity);
    const cost = times(unitCost, quantity);
    movingIssues.push({ unitCost, cost });
    stock = { quantity: stock.quantity - quantity, cost: minus(stock.cost, cost) };
  }
  return {
    availableQuantity: available.quantity,
    availableCost: available.cost,
    issuedQuantity: available.quantity - stock.quantity,
    fifoIssues,
    weightedUnitCost: per(available.cost, available.quantity),
    movingIssues,
  };
}

export interface InventoryMethodFigures {
  readonly costOfGoodsSold: string;
  readonly endingInventory: string;
  readonly grossProfit: string;
}
export interface InventoryFifoIssue {
  readonly label: string;
  readonly cost: string;
}
export interface InventoryMovingIssue extends InventoryFifoIssue {
  readonly unitCost: string;
}
/** A valid FA-8 result, in the scope's key order (D958). */
export interface InventoryCostingFigures {
  readonly status: "value";
  readonly available: { readonly quantity: string; readonly cost: string };
  readonly salesRevenue: string;
  readonly issuedQuantity: string;
  readonly endingQuantity: string;
  readonly fifo: { readonly issues: readonly InventoryFifoIssue[] } & InventoryMethodFigures;
  readonly weightedAverage: { readonly unitCost: string } & InventoryMethodFigures;
  readonly movingAverage: {
    readonly issues: readonly InventoryMovingIssue[];
  } & InventoryMethodFigures;
}

/** Cost of goods sold, ending inventory and gross profit of one method, each rounded once. */
function methodFigures(available: Ratio, revenue: Ratio, sold: Ratio): InventoryMethodFigures {
  return {
    costOfGoodsSold: money(sold),
    endingInventory: money(minus(available, sold)),
    grossProfit: money(minus(revenue, sold)),
  };
}

/** The shown figures of valid inputs: the exact layer, each value rounded once. */
export function inventoryCostingFigures(inputs: InventoryCostingInputs): InventoryCostingFigures {
  const exact = inventoryCostingExact(inputs);
  const revenue = decimal(inputs.salesRevenue);
  const labels = inputs.movements.filter(({ kind }) => kind === "issue").map(({ label }) => label);
  const total = (costs: readonly Ratio[]) => costs.reduce(plus, ZERO);
  const figures = (sold: Ratio) => methodFigures(exact.availableCost, revenue, sold);
  const moving = exact.movingIssues;
  return {
    status: "value",
    available: { quantity: String(exact.availableQuantity), cost: money(exact.availableCost) },
    salesRevenue: money(revenue),
    issuedQuantity: String(exact.issuedQuantity),
    endingQuantity: String(exact.availableQuantity - exact.issuedQuantity),
    fifo: {
      issues: exact.fifoIssues.map((cost, at) => ({ label: labels[at] ?? "", cost: money(cost) })),
      ...figures(total(exact.fifoIssues)),
    },
    weightedAverage: {
      unitCost: money(exact.weightedUnitCost),
      ...figures(times(exact.weightedUnitCost, exact.issuedQuantity)),
    },
    movingAverage: {
      issues: moving.map(({ unitCost, cost }, at) => ({
        label: labels[at] ?? "",
        unitCost: money(unitCost),
        cost: money(cost),
      })),
      ...figures(total(moving.map(({ cost }) => cost))),
    },
  };
}
