import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { SpecialOrderInputs } from "./special-order.ts";

// FAMA-19 (D945 ④⑤): the exact layer of MA-9 and the one rounding step of each shown figure. Units
// are whole numbers and amounts have at most two places, so every amount but the minimum price is a
// whole number of cents: exact and shown agree. Only the minimum price is a ratio, rounded once.

/** An exact value `n / d`; `d` is positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}

/** A well-formed amount, an input or a shown figure ("-12.30"), as a whole number of cents. */
export function cents(value: string): bigint {
  const [integer = "0", fraction = ""] = value.split(".");
  return BigInt(integer + fraction.padEnd(2, "0"));
}
const money = (units: bigint) => fixed(units, 2);

export interface SpecialOrderExact {
  readonly spareCapacity: bigint;
  readonly displacedUnits: bigint;
  /** Every amount below is in cents. */
  readonly revenue: bigint;
  readonly variableCost: bigint;
  readonly specificFixedCost: bigint;
  /** Displaced units × the regular unit contribution margin; negative when that margin is. */
  readonly opportunityCost: bigint;
  readonly incrementalProfit: bigint;
  readonly fixedCost: bigint;
  readonly profitWithoutOrder: bigint;
  readonly profitWithOrder: bigint;
  /** (variable cost + specific cost + opportunity cost) ÷ order units, in cents per unit. */
  readonly minimumPrice: Ratio;
}

/** The exact figures of inputs that pass every rule; nothing is rounded here (D904 ①). */
export function specialOrderExact(inputs: SpecialOrderInputs): SpecialOrderExact {
  const [capacity, regular, order] = [
    BigInt(inputs.capacityUnits),
    BigInt(inputs.regularUnits),
    BigInt(inputs.orderUnits),
  ];
  const unitVariableCost = cents(inputs.unitVariableCost);
  const regularMargin = cents(inputs.regularPrice) - unitVariableCost;
  const spareCapacity = capacity - regular;
  const displacedUnits = order > spareCapacity ? order - spareCapacity : 0n;
  const revenue = order * cents(inputs.orderPrice);
  const variableCost = order * unitVariableCost;
  const specificFixedCost = cents(inputs.specificFixedCost);
  const opportunityCost = displacedUnits * regularMargin;
  const relevantCost = variableCost + specificFixedCost + opportunityCost;
  const incrementalProfit = revenue - relevantCost;
  const fixedCost = cents(inputs.fixedCost);
  const profitWithoutOrder = regular * regularMargin - fixedCost;
  return {
    spareCapacity,
    displacedUnits,
    revenue,
    variableCost,
    specificFixedCost,
    opportunityCost,
    incrementalProfit,
    fixedCost,
    profitWithoutOrder,
    profitWithOrder: profitWithoutOrder + incrementalProfit,
    minimumPrice: { n: relevantCost, d: order },
  };
}

export type SpecialOrderDecision = "accept" | "reject" | "indifferent";
/** The keys and their order are fixed by the task book (FAMA-19 `result`). */
export interface SpecialOrderFigures {
  readonly status: "value";
  readonly spareCapacity: string;
  readonly displacedUnits: string;
  readonly incremental: {
    readonly revenue: string;
    readonly variableCost: string;
    readonly specificFixedCost: string;
    readonly opportunityCost: string;
    readonly profit: string;
  };
  readonly decision: SpecialOrderDecision;
  /** Rounded once to two places, half away from zero. */
  readonly minimumPrice: string;
  readonly profit: {
    readonly fixedCost: string;
    readonly withoutOrder: string;
    readonly withOrder: string;
  };
}

function decisionOf(incrementalProfit: bigint): SpecialOrderDecision {
  if (incrementalProfit > 0n) return "accept";
  return incrementalProfit < 0n ? "reject" : "indifferent";
}

/** Every figure of MA-9 as shown; only the minimum price needs rounding. */
export function specialOrderFigures(inputs: SpecialOrderInputs): SpecialOrderFigures {
  const exact = specialOrderExact(inputs);
  return {
    status: "value",
    spareCapacity: String(exact.spareCapacity),
    displacedUnits: String(exact.displacedUnits),
    incremental: {
      revenue: money(exact.revenue),
      variableCost: money(exact.variableCost),
      specificFixedCost: money(exact.specificFixedCost),
      opportunityCost: money(exact.opportunityCost),
      profit: money(exact.incrementalProfit),
    },
    decision: decisionOf(exact.incrementalProfit),
    minimumPrice: money(roundedUnits(exact.minimumPrice.n, exact.minimumPrice.d)),
    profit: {
      fixedCost: money(exact.fixedCost),
      withoutOrder: money(exact.profitWithoutOrder),
      withOrder: money(exact.profitWithOrder),
    },
  };
}
