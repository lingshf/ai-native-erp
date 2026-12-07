// MA-12 (FAMA-24, D993): a small appliance maker with 1,000 machine hours, choosing its product mix
// by contribution per hour rather than per unit. Own data in the style of textbook examples; every
// expected value is a hand-calculated constant, never computed by the system under test (D841).
// The textbook layer cannot import contracts, so the shapes below mirror
// contracts/product-mix.ts and contracts/product-mix-plan.ts instead of importing them.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface ProductMixSampleProduct {
  readonly label: string;
  readonly unitPrice: string;
  readonly unitVariableCost: string;
  readonly resourcePerUnit: string;
  readonly maxDemand: string;
}
export interface ProductMixSampleInputs {
  readonly products: readonly ProductMixSampleProduct[];
  readonly capacity: string;
  readonly fixedCosts: string;
}
/** One product row as the scope's `result` shows it, in input order. */
export interface ProductMixProductExpectation {
  readonly label: string;
  readonly unitContribution: string;
  readonly contributionPerHour: string;
  readonly rank: number | null;
  readonly quantity: number;
  readonly hoursUsed: string;
  readonly contribution: string;
  readonly demandMet: boolean;
  readonly negativeMargin: boolean;
}
/** Keys and order as the scope's `result`; shown-layer strings. */
export interface ProductMixExpectation {
  readonly status: "value";
  readonly products: readonly ProductMixProductExpectation[];
  readonly totals: {
    readonly hoursUsed: string;
    readonly idleHours: string;
    readonly contribution: string;
    readonly fixedCosts: string;
    readonly profit: string;
    readonly nextContributionPerHour: string | null;
    readonly extraHourContribution: string;
  };
  readonly byUnitContribution: {
    readonly quantities: readonly number[];
    readonly contribution: string;
    readonly profit: string;
    readonly difference: string;
  };
}
export interface ProductMixScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `productMix` scope's inputs, as decimal strings. */
  readonly inputs: ProductMixSampleInputs;
  readonly expected: ProductMixExpectation;
}

const product = (
  label: string,
  [unitPrice, unitVariableCost, resourcePerUnit, maxDemand]: readonly [
    string,
    string,
    string,
    string,
  ],
): ProductMixSampleProduct => ({ label, unitPrice, unitVariableCost, resourcePerUnit, maxDemand });
const lamp = product("A 台灯", ["120.00", "70.00", "2.50", "300"]);
const fan = product("B 风扇", ["200.00", "120.00", "5.00", "150"]);
const strip = product("C 插线板", ["45.00", "25.00", "0.80", "500"]);
// Case 3's loss-maker: 30.00 − 32.00 = −2.00 a unit, so it is never produced.
const nightLight = product("D 小夜灯", ["30.00", "32.00", "1.00", "100"]);

type Row = ProductMixProductExpectation;
const row = (
  label: string,
  [unitContribution, contributionPerHour]: readonly [string, string],
  rank: number | null,
  [quantity, hoursUsed, contribution]: readonly [number, string, string],
  demandMet: boolean,
): Row => ({
  label,
  unitContribution,
  contributionPerHour,
  rank,
  quantity,
  hoursUsed,
  contribution,
  demandMet,
  negativeMargin: rank === null,
});
const nightLightRow = row("D 小夜灯", ["-2.00", "-2.00"], null, [0, "0.00", "0.00"], false);

export const ma12ProductMix: ProductMixScenario = {
  id: "MA-12",
  title: "一家小家电厂的机器工时 / A small appliance maker's machine hours",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["10 Short-Term Decision Making"] },
    { book: "renda-guanli", chapters: ["短期经营决策"] },
    { book: "cpa-caiwu-chengben", chapters: ["短期经营决策"] },
  ],
  inputs: { products: [lamp, fan, strip], capacity: "1000.00", fixedCosts: "12000.00" },
  expected: {
    status: "value",
    products: [
      // Order C (25.00 an hour), A (50.00 / 2.50 = 20.00), B (80.00 / 5.00 = 16.00).
      row("A 台灯", ["50.00", "20.00"], 2, [240, "600.00", "12000.00"], false), // floor(600 / 2.50)
      row("B 风扇", ["80.00", "16.00"], 3, [0, "0.00", "0.00"], false),
      row("C 插线板", ["20.00", "25.00"], 1, [500, "400.00", "10000.00"], true), // 500 × 0.80
    ],
    totals: {
      hoursUsed: "1000.00",
      idleHours: "0.00",
      contribution: "22000.00", // 500 × 20.00 + 240 × 50.00
      fixedCosts: "12000.00",
      profit: "10000.00",
      nextContributionPerHour: "20.00", // A's demand is not met
      extraHourContribution: "0.00", // 1,001 hours: A is still floor(601 / 2.50) = 240
    },
    byUnitContribution: {
      // B 150 (750 hours), A floor(250 / 2.50) = 100, C 0: 12,000 + 5,000 = 17,000.00.
      quantities: [100, 150, 0],
      contribution: "17000.00",
      profit: "5000.00",
      difference: "5000.00",
    },
  },
};

type Contrast = { inputs: ProductMixSampleInputs; expected: ProductMixExpectation };
const base = ma12ProductMix;
const allMet = {
  products: [
    row("A 台灯", ["50.00", "20.00"], 2, [300, "750.00", "15000.00"], true),
    row("B 风扇", ["80.00", "16.00"], 3, [150, "750.00", "12000.00"], true),
    row("C 插线板", ["20.00", "25.00"], 1, [500, "400.00", "10000.00"], true),
  ],
  totals: {
    hoursUsed: "1900.00",
    idleHours: "1100.00",
    contribution: "37000.00", // 15,000 + 12,000 + 10,000
    fixedCosts: "12000.00",
    profit: "25000.00",
    nextContributionPerHour: null,
    extraHourContribution: "0.00",
  },
  byUnitContribution: {
    quantities: [300, 150, 500],
    contribution: "37000.00",
    profit: "25000.00",
    difference: "0.00",
  },
} as const;
const zeroFixed = { capacity: "3.00", fixedCosts: "0.00" } as const;

/** The task book's contrast cases 1, 2, 3, 3b, 4 and 5 (shown layer). */
export const ma12Contrasts = {
  // Case 1: 3,000 hours meet every demand; 1,100 hours stay idle.
  allDemandMet: {
    inputs: { ...base.inputs, capacity: "3000.00" },
    expected: { status: "value", ...allMet },
  },
  // Case 2: 999 hours; A gets 239 and 1.50 hours stay idle. One more hour makes A 240.
  oneHourShort: {
    inputs: { ...base.inputs, capacity: "999.00" },
    expected: {
      ...base.expected,
      products: [
        row("A 台灯", ["50.00", "20.00"], 2, [239, "597.50", "11950.00"], false), // floor(599 / 2.50)
        base.expected.products[1] as Row,
        base.expected.products[2] as Row,
      ],
      totals: {
        ...base.expected.totals,
        hoursUsed: "997.50",
        idleHours: "1.50",
        contribution: "21950.00",
        profit: "9950.00",
        extraHourContribution: "50.00", // 22,000.00 at 1,000 hours
      },
      // B 150 (750), A floor(249 / 2.50) = 99 (247.50), C floor(1.50 / 0.80) = 1; 0.70 idle.
      byUnitContribution: {
        quantities: [99, 150, 1],
        contribution: "16970.00", // 4,950 + 12,000 + 20
        profit: "4970.00",
        difference: "4980.00",
      },
    },
  },
  // Case 3: a loss-maker joins the sample; it is never produced and the rest is unchanged.
  negativeMargin: {
    inputs: { ...base.inputs, products: [lamp, fan, strip, nightLight] },
    expected: {
      ...base.expected,
      products: [...base.expected.products, nightLightRow],
      byUnitContribution: { ...base.expected.byUnitContribution, quantities: [100, 150, 0, 0] },
    },
  },
  // Case 3b: case 1 with the loss-maker; null comes from the positive products alone.
  allMetWithNegative: {
    inputs: { ...base.inputs, products: [lamp, fan, strip, nightLight], capacity: "3000.00" },
    expected: {
      status: "value",
      ...allMet,
      products: [...allMet.products, nightLightRow],
      byUnitContribution: { ...allMet.byUnitContribution, quantities: [300, 150, 500, 0] },
    },
  },
  // Case 4: ranking by the hour leaves an hour B cannot use; ranking by the unit earns 2.00 more.
  rankingNotOptimal: {
    inputs: {
      ...zeroFixed,
      products: [
        product("A", ["6.00", "0.00", "2.00", "1"]),
        product("B", ["8.00", "0.00", "3.00", "1"]),
      ],
    },
    expected: {
      status: "value",
      products: [
        row("A", ["6.00", "3.00"], 1, [1, "2.00", "6.00"], true),
        row("B", ["8.00", "2.67"], 2, [0, "0.00", "0.00"], false), // 8.00 / 3.00 = 2.666…
      ],
      totals: {
        hoursUsed: "2.00",
        idleHours: "1.00",
        contribution: "6.00",
        fixedCosts: "0.00",
        profit: "6.00",
        nextContributionPerHour: "2.67",
        extraHourContribution: "0.00", // 4 hours: A 1, 2 hours left, B still 0
      },
      byUnitContribution: {
        quantities: [0, 1],
        contribution: "8.00",
        profit: "8.00",
        difference: "-2.00",
      },
    },
  },
  // Case 5: the next product earns 3.00 an hour, yet one more hour adds nothing.
  approximationNotIncrement: {
    inputs: { ...zeroFixed, products: [product("A", ["9.00", "0.00", "3.00", "2"])] },
    expected: {
      status: "value",
      products: [row("A", ["9.00", "3.00"], 1, [1, "3.00", "9.00"], false)],
      totals: {
        hoursUsed: "3.00",
        idleHours: "0.00",
        contribution: "9.00",
        fixedCosts: "0.00",
        profit: "9.00",
        nextContributionPerHour: "3.00",
        extraHourContribution: "0.00", // 4 hours still make one unit
      },
      byUnitContribution: {
        quantities: [1],
        contribution: "9.00",
        profit: "9.00",
        difference: "0.00",
      },
    },
  },
} as const satisfies Record<string, Contrast>;
