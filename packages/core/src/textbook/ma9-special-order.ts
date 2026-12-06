// MA-9 (FAMA-19, D945): a furniture maker's special order, decided by incremental analysis. Own data
// in the style of textbook examples; every expected value is a hand-calculated constant, never
// computed by the system under test (D841). The textbook layer cannot import contracts, so the
// shapes below mirror contracts/special-order.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface SpecialOrderSampleInputs {
  readonly capacityUnits: string;
  readonly regularUnits: string;
  readonly regularPrice: string;
  readonly unitVariableCost: string;
  readonly fixedCost: string;
  readonly orderUnits: string;
  readonly orderPrice: string;
  readonly specificFixedCost: string;
}
/** Keys and order as the scope's `result`; shown-layer strings. */
export interface SpecialOrderExpectation {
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
  readonly decision: "accept" | "reject" | "indifferent";
  readonly minimumPrice: string;
  readonly profit: {
    readonly fixedCost: string;
    readonly withoutOrder: string;
    readonly withOrder: string;
  };
}
export interface SpecialOrderScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `specialOrder` scope's inputs, as decimal strings. */
  readonly inputs: SpecialOrderSampleInputs;
  readonly expected: SpecialOrderExpectation;
}

export const ma9SpecialOrder: SpecialOrderScenario = {
  id: "MA-9",
  title: "一家家具厂的特殊订单 / A furniture maker's special order",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["10 Short-Term Decision Making"] },
    { book: "renda-guanli", chapters: ["短期经营决策"] },
    { book: "cpa-caiwu-chengben", chapters: ["短期经营决策"] },
  ],
  inputs: {
    capacityUnits: "10000",
    regularUnits: "8500",
    regularPrice: "300.00",
    unitVariableCost: "180.00",
    fixedCost: "600000.00",
    orderUnits: "2100",
    orderPrice: "220.00",
    specificFixedCost: "15000.00",
  },
  expected: {
    status: "value",
    // 10,000 − 8,500 = 1,500 spare; 2,100 − 1,500 = 600 regular units displaced.
    spareCapacity: "1500",
    displacedUnits: "600",
    incremental: {
      revenue: "462000.00", // 2,100 × 220.00
      variableCost: "378000.00", // 2,100 × 180.00
      specificFixedCost: "15000.00",
      opportunityCost: "72000.00", // 600 × (300.00 − 180.00)
      profit: "-3000.00", // 462,000 − 378,000 − 15,000 − 72,000
    },
    decision: "reject",
    // Exactly 465,000 ÷ 2,100 = 221.428…; the shown layer rounds once.
    minimumPrice: "221.43",
    profit: {
      fixedCost: "600000.00",
      withoutOrder: "420000.00", // 8,500 × 120.00 − 600,000
      withOrder: "417000.00", // 420,000 − 3,000
    },
  },
};

/** The two layers of the minimum price: 221.43 × 2,100 = 465,003.00 ≠ 465,000.00 (D904 ①). */
export const ma9MinimumPriceLayers = {
  exactRelevantCost: "465000.00",
  shownPriceTimesUnits: "465003.00",
} as const;

type Contrast = { inputs: SpecialOrderSampleInputs; expected: SpecialOrderExpectation };
const base = ma9SpecialOrder;

/** The same factory with one or two inputs changed (shown layer). */
export const ma9Contrasts = {
  // 1,500 units fit the spare capacity: nothing is displaced.
  noDisplacement: {
    inputs: { ...base.inputs, orderUnits: "1500" },
    expected: {
      ...base.expected,
      displacedUnits: "0",
      incremental: {
        revenue: "330000.00",
        variableCost: "270000.00",
        specificFixedCost: "15000.00",
        opportunityCost: "0.00",
        profit: "45000.00",
      },
      decision: "accept",
      minimumPrice: "190.00", // 285,000 ÷ 1,500
      profit: { fixedCost: "600000.00", withoutOrder: "420000.00", withOrder: "465000.00" },
    },
  },
  // 2,000 units at 217.50: 500 displaced; revenue equals the relevant cost.
  indifferent: {
    inputs: { ...base.inputs, orderUnits: "2000", orderPrice: "217.50" },
    expected: {
      ...base.expected,
      displacedUnits: "500",
      incremental: {
        revenue: "435000.00",
        variableCost: "360000.00",
        specificFixedCost: "15000.00",
        opportunityCost: "60000.00",
        profit: "0.00",
      },
      decision: "indifferent",
      minimumPrice: "217.50", // 435,000 ÷ 2,000
      profit: { fixedCost: "600000.00", withoutOrder: "420000.00", withOrder: "420000.00" },
    },
  },
  // A regular price of 170.00 loses 10.00 a unit: displacing 600 units saves 6,000.00.
  negativeMargin: {
    inputs: { ...base.inputs, regularPrice: "170.00" },
    expected: {
      ...base.expected,
      incremental: {
        revenue: "462000.00",
        variableCost: "378000.00",
        specificFixedCost: "15000.00",
        opportunityCost: "-6000.00",
        profit: "75000.00",
      },
      decision: "accept",
      minimumPrice: "184.29", // 387,000 ÷ 2,100 = 184.285…
      profit: { fixedCost: "600000.00", withoutOrder: "-685000.00", withOrder: "-610000.00" },
    },
  },
} as const satisfies Record<string, Contrast>;
