// MA-11 (FAMA-23, D980): a furniture factory's dining-chair line, kept or dropped by comparing the
// segment margin lost with what dropping saves and earns. Own data in the style of textbook
// examples; every expected value is a hand-calculated constant, never computed by the system under
// test (D841). The textbook layer cannot import contracts, so the shapes below mirror
// contracts/keep-or-drop.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface KeepOrDropSampleInputs {
  readonly revenue: string;
  readonly variableCost: string;
  readonly avoidableFixedCost: string;
  readonly allocatedFixedCost: string;
  readonly alternativeIncome: string;
  readonly otherProductsProfit: string;
}
/** Keys and order as the scope's `result`; shown-layer strings. */
export interface KeepOrDropExpectation {
  readonly status: "value";
  readonly product: {
    readonly revenue: string;
    readonly variableCost: string;
    readonly contributionMargin: string;
    readonly avoidableFixedCost: string;
    readonly segmentMargin: string;
    readonly allocatedFixedCost: string;
    readonly operatingProfit: string;
  };
  readonly alternativeIncome: string;
  readonly change: string;
  readonly decision: "keep" | "drop" | "indifferent";
  readonly companyProfit: { readonly keep: string; readonly drop: string };
}
export interface KeepOrDropScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `keepOrDrop` scope's inputs, as decimal strings. */
  readonly inputs: KeepOrDropSampleInputs;
  readonly expected: KeepOrDropExpectation;
}

export const ma11KeepOrDrop: KeepOrDropScenario = {
  id: "MA-11",
  title: "一家家具厂的餐椅线 / A furniture factory's dining-chair line",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["10 Short-Term Decision Making"] },
    { book: "renda-guanli", chapters: ["短期经营决策"] },
    { book: "cpa-caiwu-chengben", chapters: ["短期经营决策"] },
  ],
  inputs: {
    revenue: "420000.00",
    variableCost: "273437.50",
    avoidableFixedCost: "96000.00",
    allocatedFixedCost: "75000.00",
    alternativeIncome: "0.00",
    otherProductsProfit: "186000.00",
  },
  expected: {
    status: "value",
    product: {
      revenue: "420000.00",
      variableCost: "273437.50",
      contributionMargin: "146562.50", // 420,000.00 − 273,437.50
      avoidableFixedCost: "96000.00",
      segmentMargin: "50562.50", // 146,562.50 − 96,000.00
      allocatedFixedCost: "75000.00",
      operatingProfit: "-24437.50", // 50,562.50 − 75,000.00
    },
    alternativeIncome: "0.00",
    change: "-50562.50", // 0.00 − 50,562.50
    decision: "keep",
    companyProfit: {
      keep: "161562.50", // 186,000.00 − 24,437.50
      drop: "111000.00", // 186,000.00 − 75,000.00 + 0.00
    },
  },
};

type Contrast = { inputs: KeepOrDropSampleInputs; expected: KeepOrDropExpectation };
const base = ma11KeepOrDrop;

/** The same factory with one input changed (shown layer). */
export const ma11Contrasts = {
  // The freed workshop is let for 60,000.00: dropping earns 9,437.50 more.
  rentOut: {
    inputs: { ...base.inputs, alternativeIncome: "60000.00" },
    expected: {
      ...base.expected,
      alternativeIncome: "60000.00",
      change: "9437.50", // 60,000.00 − 50,562.50
      decision: "drop",
      companyProfit: { keep: "161562.50", drop: "171000.00" }, // 186,000 − 75,000 + 60,000
    },
  },
  // An income equal to the segment margin: both choices leave 161,562.50.
  indifferent: {
    inputs: { ...base.inputs, alternativeIncome: "50562.50" },
    expected: {
      ...base.expected,
      alternativeIncome: "50562.50",
      change: "0.00",
      decision: "indifferent",
      companyProfit: { keep: "161562.50", drop: "161562.50" },
    },
  },
  // An avoidable fixed cost above the contribution margin: the segment itself loses money.
  negativeSegment: {
    inputs: { ...base.inputs, avoidableFixedCost: "160000.00" },
    expected: {
      ...base.expected,
      product: {
        ...base.expected.product,
        avoidableFixedCost: "160000.00",
        segmentMargin: "-13437.50", // 146,562.50 − 160,000.00
        operatingProfit: "-88437.50", // −13,437.50 − 75,000.00
      },
      change: "13437.50", // 0.00 + 13,437.50
      decision: "drop",
      companyProfit: { keep: "97562.50", drop: "111000.00" }, // 186,000 − 88,437.50
    },
  },
} as const satisfies Record<string, Contrast>;
