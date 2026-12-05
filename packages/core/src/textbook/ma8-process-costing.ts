// MA-8 (FAMA-17, D937): one workshop's month-end process costing by the weighted-average and FIFO
// methods. Own data in the style of textbook examples; every expected value is a hand-calculated
// constant, never computed by the system under test (D841). The textbook layer cannot import
// contracts, so the shapes below mirror contracts/process-costing.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The page's nine fields and the `processCosting` scope's inputs, as decimal strings. */
export interface ProcessCostingSampleInputs {
  readonly openingUnits: string;
  readonly openingCompletion: string;
  readonly openingMaterials: string;
  readonly openingConversion: string;
  readonly unitsStarted: string;
  readonly unitsCompleted: string;
  readonly endingCompletion: string;
  readonly currentMaterials: string;
  readonly currentConversion: string;
}
type Average =
  | { readonly status: "value"; readonly value: string }
  | { readonly status: "notApplicable"; readonly reason: "noUnitsCompleted" };
interface Split {
  readonly materials: string;
  readonly conversion: string;
}
interface Method {
  readonly equivalentUnits: Split;
  readonly unitCost: Split & { readonly total: string };
  readonly endingWip: Split & { readonly total: string };
}
/** Display layer: each value is its exact value rounded once; keys as the scope's `result`. */
export interface ProcessCostingExpectation {
  readonly status: "value";
  readonly endingUnits: string;
  readonly totalCost: string;
  readonly weightedAverage: Method & {
    readonly completed: { readonly total: string; readonly averageUnitCost: Average };
  };
  readonly fifo: Method & {
    readonly status: "value";
    readonly completed: {
      readonly openingCost: string;
      readonly toFinishOpening: string;
      readonly startedAndCompleted: string;
      readonly total: string;
      readonly averageUnitCost: Average;
    };
  };
  readonly difference: {
    readonly status: "value";
    readonly completed: string;
    readonly endingWip: string;
  };
}
export interface ProcessCostingScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: ProcessCostingSampleInputs;
  readonly expected: ProcessCostingExpectation;
}

export const ma8ProcessCosting: ProcessCostingScenario = {
  id: "MA-8",
  title: "一个车间的月末成本分配：分步法 / One workshop's month end: process costing",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["5 Process Costing"] },
    { book: "chuji-shiwu", chapters: ["第九章 产品成本核算"] },
    { book: "cpa-caiwu-chengben", chapters: ["产品成本计算"] },
  ],
  inputs: {
    openingUnits: "200",
    openingCompletion: "50",
    openingMaterials: "4000.00",
    openingConversion: "1480.00",
    unitsStarted: "1000",
    unitsCompleted: "900",
    endingCompletion: "40",
    currentMaterials: "26000.00",
    currentConversion: "23000.00",
  },
  expected: {
    status: "value",
    // 200 + 1,000 − 900; 4,000 + 1,480 + 26,000 + 23,000
    endingUnits: "300",
    totalCost: "54480.00",
    weightedAverage: {
      // 900 + 300; 900 + 300 × 40%
      equivalentUnits: { materials: "1200", conversion: "1020" },
      // 30,000 ÷ 1,200; 24,480 ÷ 1,020
      unitCost: { materials: "25.00", conversion: "24.00", total: "49.00" },
      // 900 × 49; 44,100 ÷ 900
      completed: { total: "44100.00", averageUnitCost: { status: "value", value: "49.00" } },
      // 300 × 25; 120 × 24
      endingWip: { materials: "7500.00", conversion: "2880.00", total: "10380.00" },
    },
    fifo: {
      status: "value",
      // 700 + 300; 200 × 50% + 700 + 120
      equivalentUnits: { materials: "1000", conversion: "920" },
      // 26,000 ÷ 1,000; 23,000 ÷ 920
      unitCost: { materials: "26.00", conversion: "25.00", total: "51.00" },
      // 5,480 + 100 × 25 + 700 × 51; 43,680 ÷ 900 = 48.5333…
      completed: {
        openingCost: "5480.00",
        toFinishOpening: "2500.00",
        startedAndCompleted: "35700.00",
        total: "43680.00",
        averageUnitCost: { status: "value", value: "48.53" },
      },
      // 300 × 26; 120 × 25
      endingWip: { materials: "7800.00", conversion: "3000.00", total: "10800.00" },
    },
    // 44,100 − 43,680; 10,380 − 10,800
    difference: { status: "value", completed: "420.00", endingWip: "-420.00" },
  },
};

/**
 * The two layers apart: FIFO's average cost per unit completed is exactly 43,680 ÷ 900 and shown
 * 48.53, but the shown value times 900 is 43,677.00, not the exact 43,680.00 (D937 ⑦).
 */
export const ma8RoundingFixture = {
  exactCompleted: "43680.00",
  shownAverage: "48.53",
  shownTimesUnits: "43677.00",
} as const;

/**
 * FIFO does not apply (own data): MA-8 with only 150 units completed, fewer than the 200 opening.
 * Weighted average still works: conversion units 150 + 1,050 × 40% = 570; cost per unit
 * 25 + 24,480 ÷ 570 = 67.947368…; completed 150 × that = 10,192.105263…; ending work in process
 * 1,050 × 25 + 420 × 24,480 ÷ 570 = 44,287.894736…; together 54,480.00.
 */
export const ma8OpeningNotCompleted = {
  inputs: { ...ma8ProcessCosting.inputs, unitsCompleted: "150" },
  endingUnits: "1050",
  weightedCompleted: "10192.11",
  weightedEndingWip: "44287.89",
  totalCost: "54480.00",
} as const;

/**
 * Nothing completed (own data, D940 ①): 10 units started, none completed, half done. Both methods
 * give 10 / 5 equivalent units at 100.00 each, 0.00 completed and 1,000.00 + 500.00 in process;
 * the cost per unit completed is 0 ÷ 0, not applicable.
 */
const noUnitsCompleted = { status: "notApplicable", reason: "noUnitsCompleted" } as const;
const zeroMethod = {
  equivalentUnits: { materials: "10", conversion: "5" },
  unitCost: { materials: "100.00", conversion: "100.00", total: "200.00" },
  endingWip: { materials: "1000.00", conversion: "500.00", total: "1500.00" },
};
export const ma8NoUnitsCompleted: {
  readonly inputs: ProcessCostingSampleInputs;
  readonly expected: ProcessCostingExpectation;
} = {
  inputs: {
    openingUnits: "0",
    openingCompletion: "0",
    openingMaterials: "0",
    openingConversion: "0",
    unitsStarted: "10",
    unitsCompleted: "0",
    endingCompletion: "50",
    currentMaterials: "1000.00",
    currentConversion: "500.00",
  },
  expected: {
    status: "value",
    endingUnits: "10",
    totalCost: "1500.00",
    weightedAverage: {
      ...zeroMethod,
      completed: { total: "0.00", averageUnitCost: noUnitsCompleted },
    },
    fifo: {
      status: "value",
      ...zeroMethod,
      completed: {
        openingCost: "0.00",
        toFinishOpening: "0.00",
        startedAndCompleted: "0.00",
        total: "0.00",
        averageUnitCost: noUnitsCompleted,
      },
    },
    difference: { status: "value", completed: "0.00", endingWip: "0.00" },
  },
};
