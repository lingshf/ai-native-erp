// MA-5 (FAMA-12, D903): flexible budget and overhead variances of one product, following MA-2's
// standards. Own data in the style of textbook examples; every expected value is a hand-calculated
// constant, never computed by the system under test.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

type Verdict = "favourable" | "unfavourable" | "even";
interface Variance {
  readonly amount: string;
  readonly verdict: Verdict;
  /** No amount here is rounded across zero, so no verdict carries the note (D1157). */
  readonly roundingNote: false;
}
export interface FlexibleBudgetScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The fourteen fields of the page and of the `flexibleBudget` scope, as decimal strings. */
  readonly inputs: Readonly<Record<string, string>>;
  readonly expected: {
    readonly rows: readonly {
      readonly key: string;
      readonly actual: string;
      readonly flexible: string;
      readonly static: string;
      readonly flexibleVariance: Variance;
      readonly volumeVariance: Variance;
    }[];
    readonly overhead: {
      readonly standardHours: string;
      readonly budgetHours: string;
      readonly fixedRate: string;
      readonly appliedVariable: string;
      readonly appliedFixed: string;
      readonly applied: string;
      readonly actual: string;
      readonly total: Variance;
      readonly variances: readonly ({ readonly kind: string } & Variance)[];
    };
  };
}

const U = (amount: string): Variance => ({ amount, verdict: "unfavourable", roundingNote: false });
const F = (amount: string): Variance => ({ amount, verdict: "favourable", roundingNote: false });
const even: Variance = { amount: "0.00", verdict: "even", roundingNote: false };

function row(
  key: string,
  actual: string,
  flexible: string,
  budget: string,
  flexibleVariance: Variance,
  volumeVariance: Variance,
) {
  return { key, actual, flexible, static: budget, flexibleVariance, volumeVariance };
}

export const ma5FlexibleBudget: FlexibleBudgetScenario = {
  id: "MA-5",
  title: "木制收纳盒二月：弹性预算与制造费用差异 / Wooden storage box, February: flexible budget",
  source: "自编，仿教材例题风格",
  references: [
    {
      book: "openstax-ma",
      chapters: ["7 Budgeting (7.2)", "8 Standard Costs and Variances (8.4–8.5)"],
    },
    { book: "renda-guanli", chapters: ["第八章 标准成本法"] },
    { book: "cpa-caiwu-chengben", chapters: ["第十三章 标准成本法"] },
  ],
  inputs: {
    budgetUnits: "1200",
    actualUnits: "1000",
    standardPrice: "90",
    actualPrice: "88",
    standardMaterialPerUnit: "30",
    standardLaborPerUnit: "20",
    standardHoursPerUnit: "0.5",
    variableOverheadRate: "8",
    fixedOverheadBudget: "12000",
    actualMaterial: "30450",
    actualLabor: "21320",
    actualHours: "520",
    actualVariableOverhead: "4420",
    actualFixedOverhead: "12500",
  },
  expected: {
    // Flexible = 1,000 × standard; static = 1,200 × standard. Variable overhead per unit 0.5 × 8.
    rows: [
      // 1,000 × 88; 1,000 × 90; 1,200 × 90
      row("revenue", "88000.00", "90000.00", "108000.00", U("-2000.00"), U("-18000.00")),
      // MA-2: price −1,050 + usage 1,500 = +450
      row("materials", "30450.00", "30000.00", "36000.00", U("450.00"), F("-6000.00")),
      // MA-2: rate 520 + efficiency 800 = +1,320
      row("labor", "21320.00", "20000.00", "24000.00", U("1320.00"), F("-4000.00")),
      row("variableOverhead", "4420.00", "4000.00", "4800.00", U("420.00"), F("-800.00")),
      // revenue − materials − labour − variable overhead
      row("contribution", "31810.00", "36000.00", "43200.00", U("-4190.00"), U("-7200.00")),
      row("fixedOverhead", "12500.00", "12000.00", "12000.00", U("500.00"), even),
      row("operatingProfit", "19310.00", "24000.00", "31200.00", U("-4690.00"), U("-7200.00")),
    ],
    overhead: {
      // SH = 1,000 × 0.5; BH = 1,200 × 0.5; fixed rate 12,000 / 600
      standardHours: "500.00",
      budgetHours: "600.00",
      fixedRate: "20.00",
      // 500 × 8; 500 × 20
      appliedVariable: "4000.00",
      appliedFixed: "10000.00",
      applied: "14000.00",
      // 4,420 + 12,500
      actual: "16920.00",
      total: U("2920.00"),
      variances: [
        // 4,420 − 4,000 − 160
        { kind: "variableSpending", ...U("260.00") },
        // (520 − 500) × 8
        { kind: "variableEfficiency", ...U("160.00") },
        // 12,500 − 12,000
        { kind: "fixedSpending", ...U("500.00") },
        // 12,000 − 10,000
        { kind: "fixedVolume", ...U("2000.00") },
      ],
    },
  },
};
