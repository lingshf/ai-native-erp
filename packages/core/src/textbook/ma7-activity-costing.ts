// MA-7 (FAMA-15, D923): activity-based costing of two school bags against one labour-hour rate.
// Own data in the style of textbook examples; every expected value is a hand-calculated constant,
// never computed by the system under test (D841). The textbook layer cannot import contracts, so
// the shapes below mirror contracts/activity-costing.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

interface ProductInput {
  readonly name: string;
  readonly units: string;
  readonly unitDirectCost: string;
  readonly laborHours: string;
}
interface ActivityInput {
  readonly name: string;
  readonly cost: string;
  readonly driver: string;
  readonly usage: readonly string[];
}
export interface ActivityCostingSampleInputs {
  readonly products: readonly ProductInput[];
  readonly activities: readonly ActivityInput[];
}
/** Display layer: each value is its exact value rounded once; keys as the scope's `result`. */
export interface ActivityCostingExpectation {
  readonly status: "value";
  readonly activities: readonly { readonly name: string; readonly rate: string }[];
  readonly traditionalRate: { readonly status: "value"; readonly display: string };
  readonly products: readonly {
    readonly name: string;
    readonly abcOverhead: string;
    readonly abcUnitOverhead: string;
    readonly abcUnitCost: string;
    readonly traditional: {
      readonly status: "value";
      readonly overhead: string;
      readonly unitOverhead: string;
      readonly unitCost: string;
      readonly difference: string;
      readonly verdict: "undercosted" | "overcosted" | "even";
    };
  }[];
}
export interface ActivityCostingScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `activityCosting` scope's inputs, as decimal strings. */
  readonly inputs: ActivityCostingSampleInputs;
  readonly expected: ActivityCostingExpectation;
  /** Exact layer: both methods' allocations add up to the activity costs. */
  readonly totalCost: string;
}

export const ma7ActivityCosting: ActivityCostingScenario = {
  id: "MA-7",
  title: "两种书包：作业成本法 / Two school bags: activity-based costing",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["6 Activity-Based, Variable, and Absorption Costing"] },
    { book: "renda-guanli", chapters: ["作业成本计算"] },
    { book: "cpa-caiwu-chengben", chapters: ["作业成本法"] },
  ],
  inputs: {
    products: [
      { name: "A（标准款）", units: "1000", unitDirectCost: "70", laborHours: "4000" },
      { name: "B（定制款）", units: "200", unitDirectCost: "150", laborHours: "1000" },
    ],
    activities: [
      { name: "生产准备", cost: "30000", driver: "准备次数", usage: ["10", "20"] },
      { name: "质量检验", cost: "20000", driver: "检验次数", usage: ["40", "60"] },
      { name: "机器运行", cost: "50000", driver: "机器小时", usage: ["4000", "1000"] },
    ],
  },
  expected: {
    status: "value",
    activities: [
      // 30,000 ÷ 30; 20,000 ÷ 100; 50,000 ÷ 5,000
      { name: "生产准备", rate: "1000.00" },
      { name: "质量检验", rate: "200.00" },
      { name: "机器运行", rate: "10.00" },
    ],
    // 100,000 ÷ (4,000 + 1,000) hours
    traditionalRate: { status: "value", display: "20.00" },
    products: [
      {
        name: "A（标准款）",
        // 10 × 1,000 + 40 × 200 + 4,000 × 10 = 58,000; ÷ 1,000 units = 58; + 70
        abcOverhead: "58000.00",
        abcUnitOverhead: "58.00",
        abcUnitCost: "128.00",
        // 4,000 × 20 = 80,000; ÷ 1,000 = 80; + 70 = 150; 128 − 150 = −22
        traditional: {
          status: "value",
          overhead: "80000.00",
          unitOverhead: "80.00",
          unitCost: "150.00",
          difference: "-22.00",
          verdict: "overcosted",
        },
      },
      {
        name: "B（定制款）",
        // 20 × 1,000 + 60 × 200 + 1,000 × 10 = 42,000; ÷ 200 units = 210; + 150
        abcOverhead: "42000.00",
        abcUnitOverhead: "210.00",
        abcUnitCost: "360.00",
        // 1,000 × 20 = 20,000; ÷ 200 = 100; + 150 = 250; 360 − 250 = 110
        traditional: {
          status: "value",
          overhead: "20000.00",
          unitOverhead: "100.00",
          unitCost: "250.00",
          difference: "110.00",
          verdict: "undercosted",
        },
      },
    ],
  },
  // 58,000 + 42,000 = 80,000 + 20,000 = 30,000 + 20,000 + 50,000
  totalCost: "100000.00",
};

/**
 * The two layers apart (own data): one activity of 100.00 shared equally by three products. Each
 * product's exact allocation is 100/3, shown 33.33; the shown rows add up to 99.99 while the
 * exact total stays 100.00.
 */
export const ma7RoundingFixture = {
  inputs: {
    products: ["P1", "P2", "P3"].map((name) => ({
      name,
      units: "1",
      unitDirectCost: "0",
      laborHours: "1",
    })),
    activities: [{ name: "X", cost: "100", driver: "D", usage: ["1", "1", "1"] }],
  },
  shownAllocation: "33.33",
  shownRowsSum: "99.99",
  totalCost: "100.00",
} as const satisfies {
  inputs: ActivityCostingSampleInputs;
  shownAllocation: string;
  shownRowsSum: string;
  totalCost: string;
};
