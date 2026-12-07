// MA-10 (FAMA-21, D959): an appliance maker's motor part, made or bought by comparing relevant
// costs. Own data in the style of textbook examples; every expected value is a hand-calculated
// constant, never computed by the system under test (D841). The textbook layer cannot import
// contracts, so the shapes below mirror contracts/make-or-buy-shown.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface MakeOrBuySampleInputs {
  readonly requiredUnits: string;
  readonly directMaterials: string;
  readonly directLabor: string;
  readonly variableOverhead: string;
  readonly avoidableFixedCost: string;
  readonly allocatedFixedCost: string;
  readonly purchasePrice: string;
  readonly idleCapacityIncome: string;
}
/** Keys and order as the scope's `result`; shown-layer strings. */
export interface MakeOrBuyExpectation {
  readonly status: "value";
  readonly make: {
    readonly variableCost: string;
    readonly avoidableFixedCost: string;
    readonly opportunityCost: string;
    readonly relevantCost: string;
  };
  readonly buy: { readonly purchaseCost: string };
  readonly difference: string;
  readonly decision: "make" | "buy" | "indifferent";
  readonly maximumPurchasePrice: string;
  readonly fullCost: {
    readonly allocatedFixedCost: string;
    readonly total: string;
    readonly unitCost: string;
  };
}
export interface MakeOrBuyScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `makeOrBuy` scope's inputs, as decimal strings. */
  readonly inputs: MakeOrBuySampleInputs;
  readonly expected: MakeOrBuyExpectation;
}

const fullCost = {
  allocatedFixedCost: "156000.00",
  total: "1004500.00", // 764,500 + 84,000 + 156,000
  unitCost: "91.32", // exactly 1,004,500 ÷ 11,000 = 91.318…; the shown layer rounds once
};

export const ma10MakeOrBuy: MakeOrBuyScenario = {
  id: "MA-10",
  title: "一家电器厂的电机部件 / An appliance maker's motor part",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["10 Short-Term Decision Making"] },
    { book: "renda-guanli", chapters: ["短期经营决策"] },
    { book: "cpa-caiwu-chengben", chapters: ["短期经营决策"] },
  ],
  inputs: {
    requiredUnits: "11000",
    directMaterials: "38.00",
    directLabor: "22.00",
    variableOverhead: "9.50",
    avoidableFixedCost: "84000.00",
    allocatedFixedCost: "156000.00",
    purchasePrice: "78.00",
    idleCapacityIncome: "30000.00",
  },
  expected: {
    status: "value",
    make: {
      variableCost: "764500.00", // 11,000 × (38.00 + 22.00 + 9.50)
      avoidableFixedCost: "84000.00",
      opportunityCost: "30000.00", // the rent given up by making
      relevantCost: "878500.00", // 764,500 + 84,000 + 30,000
    },
    buy: { purchaseCost: "858000.00" }, // 11,000 × 78.00
    difference: "-20500.00", // 858,000 − 878,500
    decision: "buy",
    maximumPurchasePrice: "79.86", // exactly 878,500 ÷ 11,000 = 79.863…
    fullCost,
  },
};

/** The two layers of the maximum price: 79.86 × 11,000 = 878,460.00 ≠ 878,500.00 (D904 ①). */
export const ma10MaximumPriceLayers = {
  exactRelevantCost: "878500.00",
  shownPriceTimesUnits: "878460.00",
} as const;

type Contrast = { inputs: MakeOrBuySampleInputs; expected: MakeOrBuyExpectation };
const base = ma10MakeOrBuy;

/** The same factory with the idle capacity's income changed (shown layer). */
export const ma10Contrasts = {
  // No rent: making is 9,500.00 cheaper, though the full unit cost 91.32 is above 78.00.
  noRental: {
    inputs: { ...base.inputs, idleCapacityIncome: "0.00" },
    expected: {
      ...base.expected,
      make: { ...base.expected.make, opportunityCost: "0.00", relevantCost: "848500.00" },
      difference: "9500.00",
      decision: "make",
      maximumPurchasePrice: "77.14", // 848,500 ÷ 11,000 = 77.136…
    },
  },
  // Rent of 9,500.00: both options cost 858,000.00.
  indifferent: {
    inputs: { ...base.inputs, idleCapacityIncome: "9500.00" },
    expected: {
      ...base.expected,
      make: { ...base.expected.make, opportunityCost: "9500.00", relevantCost: "858000.00" },
      difference: "0.00",
      decision: "indifferent",
      maximumPurchasePrice: "78.00", // 858,000 ÷ 11,000
    },
  },
} as const satisfies Record<string, Contrast>;
