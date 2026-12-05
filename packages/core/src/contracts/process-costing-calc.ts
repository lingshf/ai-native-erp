import type { ProcessCostingInputs } from "./process-costing.ts";
import {
  add,
  compare,
  decimal,
  div,
  isZero,
  mul,
  ONE,
  type Ratio,
  sub,
  sum,
  ZERO,
} from "./process-costing-ratio.ts";

// FAMA-17 (D937): both methods of MA-8 on the exact layer (D904 ①); process-costing-shown.ts
// rounds each figure once. The caller has checked the inputs (`processCostingIssues`) first.

/** The nine inputs as exact numbers; the two completion percentages as fractions of one. */
export interface ProcessCostingExactInputs {
  readonly openingUnits: Ratio;
  readonly openingCompletion: Ratio;
  readonly openingMaterials: Ratio;
  readonly openingConversion: Ratio;
  readonly unitsStarted: Ratio;
  readonly unitsCompleted: Ratio;
  readonly endingCompletion: Ratio;
  readonly currentMaterials: Ratio;
  readonly currentConversion: Ratio;
}
const HUNDRED: Ratio = { n: 100n, d: 1n };

export function exactInputs(inputs: ProcessCostingInputs): ProcessCostingExactInputs {
  const value = (key: keyof ProcessCostingInputs) => decimal(inputs[key]);
  return {
    openingUnits: value("openingUnits"),
    openingCompletion: div(value("openingCompletion"), HUNDRED),
    openingMaterials: value("openingMaterials"),
    openingConversion: value("openingConversion"),
    unitsStarted: value("unitsStarted"),
    unitsCompleted: value("unitsCompleted"),
    endingCompletion: div(value("endingCompletion"), HUNDRED),
    currentMaterials: value("currentMaterials"),
    currentConversion: value("currentConversion"),
  };
}

/** Opening work in process plus units started, less units completed; negative when over. */
export const endingUnitsOf = (q: ProcessCostingExactInputs) =>
  sub(add(q.openingUnits, q.unitsStarted), q.unitsCompleted);

/** The weighted-average method's equivalent units: completed plus ending work in process. */
export function weightedEquivalentUnits(q: ProcessCostingExactInputs) {
  const ending = endingUnitsOf(q);
  return {
    materials: add(q.unitsCompleted, ending),
    conversion: add(q.unitsCompleted, mul(ending, q.endingCompletion)),
  };
}

/** One method's figures, exact. The FIFO-only parts are zero for the weighted average. */
export interface ProcessCostingExactMethod {
  readonly equivalentUnits: { readonly materials: Ratio; readonly conversion: Ratio };
  readonly unitCost: { readonly materials: Ratio; readonly conversion: Ratio };
  readonly completed: Ratio;
  readonly openingCost: Ratio;
  readonly toFinishOpening: Ratio;
  readonly startedAndCompleted: Ratio;
  readonly endingWip: { readonly materials: Ratio; readonly conversion: Ratio };
}
export type ProcessCostingFifoNotApplicable = {
  readonly status: "notApplicable";
  readonly reason: "openingNotCompleted" | "zeroEquivalentUnits";
};
export interface ProcessCostingExact {
  readonly endingUnits: Ratio;
  readonly totalCost: Ratio;
  readonly weightedAverage: ProcessCostingExactMethod;
  readonly fifo: ProcessCostingExactMethod | ProcessCostingFifoNotApplicable;
}

function endingWip(q: ProcessCostingExactInputs, unitCost: ProcessCostingExactMethod["unitCost"]) {
  const ending = endingUnitsOf(q);
  return {
    materials: mul(ending, unitCost.materials),
    conversion: mul(mul(ending, q.endingCompletion), unitCost.conversion),
  };
}

function weightedAverage(q: ProcessCostingExactInputs): ProcessCostingExactMethod {
  const equivalentUnits = weightedEquivalentUnits(q);
  const unitCost = {
    materials: div(add(q.openingMaterials, q.currentMaterials), equivalentUnits.materials),
    conversion: div(add(q.openingConversion, q.currentConversion), equivalentUnits.conversion),
  };
  return {
    equivalentUnits,
    unitCost,
    completed: mul(q.unitsCompleted, add(unitCost.materials, unitCost.conversion)),
    openingCost: ZERO,
    toFinishOpening: ZERO,
    startedAndCompleted: ZERO,
    endingWip: endingWip(q, unitCost),
  };
}

/** First in, first out: opening work in process is finished first (D937 ⑥). */
function fifo(q: ProcessCostingExactInputs): ProcessCostingExact["fifo"] {
  if (compare(q.unitsCompleted, q.openingUnits) < 0)
    return { status: "notApplicable", reason: "openingNotCompleted" };
  const startedAndCompleted = sub(q.unitsCompleted, q.openingUnits);
  const toFinish = mul(q.openingUnits, sub(ONE, q.openingCompletion));
  const ending = endingUnitsOf(q);
  const equivalentUnits = {
    materials: add(startedAndCompleted, ending),
    conversion: sum(toFinish, startedAndCompleted, mul(ending, q.endingCompletion)),
  };
  if (isZero(equivalentUnits.materials) || isZero(equivalentUnits.conversion))
    return { status: "notApplicable", reason: "zeroEquivalentUnits" };
  const unitCost = {
    materials: div(q.currentMaterials, equivalentUnits.materials),
    conversion: div(q.currentConversion, equivalentUnits.conversion),
  };
  const openingCost = add(q.openingMaterials, q.openingConversion);
  const toFinishOpening = mul(toFinish, unitCost.conversion);
  const startedCost = mul(startedAndCompleted, add(unitCost.materials, unitCost.conversion));
  return {
    equivalentUnits,
    unitCost,
    completed: sum(openingCost, toFinishOpening, startedCost),
    openingCost,
    toFinishOpening,
    startedAndCompleted: startedCost,
    endingWip: endingWip(q, unitCost),
  };
}

/** Both methods exactly; the inputs must already have passed `processCostingIssues`. */
export function processCostingExact(inputs: ProcessCostingInputs): ProcessCostingExact {
  const q = exactInputs(inputs);
  return {
    endingUnits: endingUnitsOf(q),
    totalCost: sum(
      q.openingMaterials,
      q.openingConversion,
      q.currentMaterials,
      q.currentConversion,
    ),
    weightedAverage: weightedAverage(q),
    fifo: fifo(q),
  };
}
