import type { ProcessCostingInputs } from "./process-costing.ts";
import {
  processCostingExact,
  type ProcessCostingExact,
  type ProcessCostingExactMethod,
  type ProcessCostingFifoNotApplicable,
} from "./process-costing-calc.ts";
import {
  add,
  compare,
  decimal,
  div,
  isZero,
  money,
  type Ratio,
  sub,
  units,
} from "./process-costing-ratio.ts";

// FAMA-17 (D937 ⑦, D940 ①): the shown layer of MA-8. Each figure is rounded once from the exact
// layer; the two unit costs stay apart: `unitCost` per equivalent unit, `averageUnitCost` per unit
// completed, which is not applicable when nothing was completed.
export type ProcessCostingAverageUnitCost =
  | { readonly status: "value"; readonly value: string }
  | { readonly status: "notApplicable"; readonly reason: "noUnitsCompleted" };
interface Split {
  readonly materials: string;
  readonly conversion: string;
}
interface MethodShown {
  readonly equivalentUnits: Split;
  readonly unitCost: Split & { readonly total: string };
  readonly endingWip: Split & { readonly total: string };
}
export interface ProcessCostingWeightedAverage extends MethodShown {
  readonly completed: {
    readonly total: string;
    readonly averageUnitCost: ProcessCostingAverageUnitCost;
  };
}
export type ProcessCostingFifo =
  | (MethodShown & {
      readonly status: "value";
      readonly completed: {
        readonly openingCost: string;
        readonly toFinishOpening: string;
        readonly startedAndCompleted: string;
        readonly total: string;
        readonly averageUnitCost: ProcessCostingAverageUnitCost;
      };
    })
  | ProcessCostingFifoNotApplicable;
export type ProcessCostingDifference =
  | { readonly status: "value"; readonly completed: string; readonly endingWip: string }
  | { readonly status: "notApplicable"; readonly reason: "fifoNotApplicable" };
/** The shown figures; the keys and their order are the interpret context's (D937 ⑨). */
export interface ProcessCostingFigures {
  readonly status: "value";
  readonly endingUnits: string;
  readonly totalCost: string;
  readonly weightedAverage: ProcessCostingWeightedAverage;
  readonly fifo: ProcessCostingFifo;
  readonly difference: ProcessCostingDifference;
}

const endingTotal = (method: ProcessCostingExactMethod) =>
  add(method.endingWip.materials, method.endingWip.conversion);

function averageUnitCost(completed: Ratio, unitsCompleted: Ratio): ProcessCostingAverageUnitCost {
  return isZero(unitsCompleted)
    ? { status: "notApplicable", reason: "noUnitsCompleted" }
    : { status: "value", value: money(div(completed, unitsCompleted)) };
}

function shown(method: ProcessCostingExactMethod): MethodShown {
  const { equivalentUnits: eu, unitCost: uc, endingWip: wip } = method;
  return {
    equivalentUnits: { materials: units(eu.materials), conversion: units(eu.conversion) },
    unitCost: {
      materials: money(uc.materials),
      conversion: money(uc.conversion),
      total: money(add(uc.materials, uc.conversion)),
    },
    endingWip: {
      materials: money(wip.materials),
      conversion: money(wip.conversion),
      total: money(endingTotal(method)),
    },
  };
}

function shownFifo(exact: ProcessCostingExact, completed: Ratio): ProcessCostingFifo {
  const method = exact.fifo;
  if ("status" in method) return method;
  const { equivalentUnits, unitCost, endingWip } = shown(method);
  return {
    status: "value",
    equivalentUnits,
    unitCost,
    completed: {
      openingCost: money(method.openingCost),
      toFinishOpening: money(method.toFinishOpening),
      startedAndCompleted: money(method.startedAndCompleted),
      total: money(method.completed),
      averageUnitCost: averageUnitCost(method.completed, completed),
    },
    endingWip,
  };
}

function difference(exact: ProcessCostingExact): ProcessCostingDifference {
  const { weightedAverage: average, fifo: first } = exact;
  if ("status" in first) return { status: "notApplicable", reason: "fifoNotApplicable" };
  return {
    status: "value",
    completed: money(sub(average.completed, first.completed)),
    endingWip: money(sub(endingTotal(average), endingTotal(first))),
  };
}

/**
 * AUDIT-08 (D1158 ③): what the ✦ demo answer may say about the two methods, judged on the exact
 * layer — never on shown text, never through Number, never by comparing rounded amounts.
 * - `openingWip` → true: the opening work's cost makes FIFO's figure differ in kind ("口径不同");
 *   false: both methods share out only this month's costs, so they are the same.
 * - `allocation` → `fifoNotApplicable`: only the weighted average shares out the cost;
 *   `same`: both methods split the cost the same way between completed and ending work;
 *   `different`: they split it differently.
 * The outbound text says none of these. The inputs must already have passed
 * `processCostingIssues`.
 */
export type ProcessCostingAllocation = "fifoNotApplicable" | "same" | "different";
export interface ProcessCostingClaims {
  readonly openingWip: boolean;
  readonly allocation: ProcessCostingAllocation;
}

function allocation({
  weightedAverage: average,
  fifo: first,
}: ProcessCostingExact): ProcessCostingAllocation {
  if ("status" in first) return "fifoNotApplicable";
  const sameCompleted = compare(average.completed, first.completed) === 0;
  const sameEnding = compare(endingTotal(average), endingTotal(first)) === 0;
  return sameCompleted && sameEnding ? "same" : "different";
}

export function processCostingClaims(inputs: ProcessCostingInputs): ProcessCostingClaims {
  return {
    openingWip: !isZero(decimal(inputs.openingUnits)),
    allocation: allocation(processCostingExact(inputs)),
  };
}

/** Both methods and their difference, each figure rounded once from the exact layer. */
export function processCostingFigures(inputs: ProcessCostingInputs): ProcessCostingFigures {
  const exact = processCostingExact(inputs);
  const completed = decimal(inputs.unitsCompleted);
  const average = exact.weightedAverage;
  const { equivalentUnits, unitCost, endingWip } = shown(average);
  return {
    status: "value",
    endingUnits: units(exact.endingUnits),
    totalCost: money(exact.totalCost),
    weightedAverage: {
      equivalentUnits,
      unitCost,
      completed: {
        total: money(average.completed),
        averageUnitCost: averageUnitCost(average.completed, completed),
      },
      endingWip,
    },
    fifo: shownFifo(exact, completed),
    difference: difference(exact),
  };
}
