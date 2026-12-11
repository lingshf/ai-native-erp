import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { MakeOrBuyInputs } from "./make-or-buy.ts";

// FAMA-21 (D959): the exact layer of MA-10 and the one rounding step of each shown figure. Units
// are whole numbers and amounts have at most two places, so every cost and the difference are whole
// cents: exact and shown agree. Only the two unit prices are ratios, each rounded once.

/** An exact value `n / d`; `d` is positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}

// Kept out of exact-decimal.ts so the chunk other routes share stays ±0 (D959 AC8).
/** A well-formed non-negative amount of at most two places as a whole number of cents. */
function centsOf(value: string): bigint {
  const [integer = "0", fraction = ""] = value.split(".");
  return BigInt(integer + fraction.padEnd(2, "0"));
}

const money = (cents: bigint) => fixed(cents, 2);

export interface MakeOrBuyExact {
  /** Every amount below is in cents. */
  readonly variableCost: bigint;
  readonly avoidableFixedCost: bigint;
  /** The idle capacity's income, given up when the part is made. */
  readonly opportunityCost: bigint;
  readonly makeRelevantCost: bigint;
  readonly purchaseCost: bigint;
  /** Purchase cost less the relevant cost of making. */
  readonly difference: bigint;
  readonly allocatedFixedCost: bigint;
  /** Variable cost + avoidable fixed cost + allocated fixed cost; for contrast only. */
  readonly fullCost: bigint;
  /** The relevant cost of making ÷ required units, in cents per unit. */
  readonly maximumPurchasePrice: Ratio;
  /** The full cost ÷ required units, in cents per unit. */
  readonly fullUnitCost: Ratio;
}

/** The exact figures of inputs that pass every rule; nothing is rounded here (D904 ①). */
export function makeOrBuyExact(inputs: MakeOrBuyInputs): MakeOrBuyExact {
  const units = BigInt(inputs.requiredUnits);
  const unitVariableCost =
    centsOf(inputs.directMaterials) +
    centsOf(inputs.directLabor) +
    centsOf(inputs.variableOverhead);
  const variableCost = units * unitVariableCost;
  const avoidableFixedCost = centsOf(inputs.avoidableFixedCost);
  const opportunityCost = centsOf(inputs.idleCapacityIncome);
  const makeRelevantCost = variableCost + avoidableFixedCost + opportunityCost;
  const purchaseCost = units * centsOf(inputs.purchasePrice);
  const allocatedFixedCost = centsOf(inputs.allocatedFixedCost);
  const fullCost = variableCost + avoidableFixedCost + allocatedFixedCost;
  return {
    variableCost,
    avoidableFixedCost,
    opportunityCost,
    makeRelevantCost,
    purchaseCost,
    difference: purchaseCost - makeRelevantCost,
    allocatedFixedCost,
    fullCost,
    maximumPurchasePrice: { n: makeRelevantCost, d: units },
    fullUnitCost: { n: fullCost, d: units },
  };
}

export type MakeOrBuyDecision = "make" | "buy" | "indifferent";
/** The keys and their order are fixed by the task book (FAMA-21 `result`). */
export interface MakeOrBuyFigures {
  readonly status: "value";
  readonly make: {
    readonly variableCost: string;
    readonly avoidableFixedCost: string;
    readonly opportunityCost: string;
    readonly relevantCost: string;
  };
  readonly buy: { readonly purchaseCost: string };
  readonly difference: string;
  readonly decision: MakeOrBuyDecision;
  /** Rounded once to two places, half away from zero. */
  readonly maximumPurchasePrice: string;
  readonly fullCost: {
    readonly allocatedFixedCost: string;
    readonly total: string;
    /** Rounded once to two places; never compared with the purchase price by the decision. */
    readonly unitCost: string;
  };
}

function decisionOf(difference: bigint): MakeOrBuyDecision {
  if (difference > 0n) return "make";
  return difference < 0n ? "buy" : "indifferent";
}

const rounded = ({ n, d }: Ratio) => money(roundedUnits(n, d));

/** Every figure of MA-10 as shown; only the two unit prices need rounding. */
export function makeOrBuyFigures(inputs: MakeOrBuyInputs): MakeOrBuyFigures {
  const exact = makeOrBuyExact(inputs);
  return {
    status: "value",
    make: {
      variableCost: money(exact.variableCost),
      avoidableFixedCost: money(exact.avoidableFixedCost),
      opportunityCost: money(exact.opportunityCost),
      relevantCost: money(exact.makeRelevantCost),
    },
    buy: { purchaseCost: money(exact.purchaseCost) },
    difference: money(exact.difference),
    decision: decisionOf(exact.difference),
    maximumPurchasePrice: rounded(exact.maximumPurchasePrice),
    fullCost: {
      allocatedFixedCost: money(exact.allocatedFixedCost),
      total: money(exact.fullCost),
      unitCost: rounded(exact.fullUnitCost),
    },
  };
}

/**
 * AUDIT-08 (D1158 ④, MA10-2): which costs the full cost is made of, against the relevant cost of
 * making. Amounts are whole cents, so the shown figures are exact here. It judges what the costs
 * are made of, never their size: the decision always follows the exact total `difference`.
 * - `allocated` → ✦ demo "the full unit cost includes the allocated cost";
 * - `opportunityOnly` → ✦ demo "no allocated cost; the full unit cost leaves out the opportunity
 *   cost";
 * - `none` → ✦ demo "made of the same costs, but the decision still follows the total difference".
 * The outbound text is one rule for every value and does not read this.
 */
export type MakeOrBuyFullCostGap = "allocated" | "opportunityOnly" | "none";
export interface MakeOrBuyClaims {
  readonly fullCostGap: MakeOrBuyFullCostGap;
  /**
   * AUDIT-12 (D1161) MA10-3: when buying wins and the idle capacity earns an income, that income
   * against the buy saving (−`difference`): `exceeds` → ✦ demo "the saving comes from the idle
   * capacity's income"; `equals` → "without it, making and buying would cost the same"; null
   * (smaller, or no such income, or not buy) → no sentence on where the saving comes from.
   */
  readonly buySavingSource: "exceeds" | "equals" | null;
}

export function makeOrBuyClaims(result: MakeOrBuyFigures): MakeOrBuyClaims {
  return { fullCostGap: fullCostGap(result), buySavingSource: buySavingSource(result) };
}

function fullCostGap(result: MakeOrBuyFigures): MakeOrBuyFullCostGap {
  if (centsOf(result.fullCost.allocatedFixedCost) > 0n) return "allocated";
  return centsOf(result.make.opportunityCost) > 0n ? "opportunityOnly" : "none";
}

function buySavingSource(result: MakeOrBuyFigures): MakeOrBuyClaims["buySavingSource"] {
  const opportunity = centsOf(result.make.opportunityCost);
  if (result.decision !== "buy" || opportunity <= 0n) return null;
  const saving = -centsOf(result.difference);
  if (opportunity > saving) return "exceeds";
  return opportunity === saving ? "equals" : null;
}
