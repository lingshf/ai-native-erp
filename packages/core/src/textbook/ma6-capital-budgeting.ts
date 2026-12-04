// MA-6 (FAMA-13, D904): capital budgeting for one machine replacement. Own data in the style of
// textbook examples; every expected value is a hand-calculated constant, never computed by the
// system under test.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface CapitalBudgetingScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `capitalBudget` scope's inputs, as decimal strings. */
  readonly inputs: {
    readonly initialInvestment: string;
    readonly discountRate: string;
    readonly cashFlows: readonly string[];
  };
  readonly expected: {
    /** Display layer: each value is its exact value rounded once. */
    readonly years: readonly {
      readonly year: number;
      readonly cashFlow: string;
      readonly discountFactor: string;
      readonly presentValue: string;
      readonly cumulativeCashFlow: string;
      readonly cumulativePresentValue: string;
    }[];
    readonly presentValueTotal: string;
    readonly npv: string;
    readonly profitabilityIndex: string;
    readonly payback: string;
    readonly discountedPayback: string;
    readonly irr: string;
    /** Display layer: the five shown present values added up; one cent below the total. */
    readonly shownPresentValueSum: string;
    /** The wrong method: rounded present values added up, minus the investment. */
    readonly roundedRowsNpv: string;
    /** Exact layer, at 20%: the net present value rounded once. */
    readonly npvAt20: string;
  };
}

export const ma6CapitalBudgeting: CapitalBudgetingScenario = {
  id: "MA-6",
  title: "包装机更新：资本预算 / Packaging machine replacement: capital budgeting",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["11 Capital Budgeting Decisions"] },
    { book: "renda-guanli", chapters: ["长期投资决策"] },
    { book: "cpa-caiwu-chengben", chapters: ["投资项目资本预算"] },
  ],
  // Year 5 includes a salvage value of 10,000.
  inputs: {
    initialInvestment: "100000",
    discountRate: "10",
    cashFlows: ["30000", "30000", "30000", "30000", "40000"],
  },
  expected: {
    years: [
      // 30,000 ÷ 1.1 = 27,272.7272…; factor 1 ÷ 1.1 = 0.9090909…
      year(1, "30000.00", "0.909091", "27272.73", "-70000.00", "-72727.27"),
      // 30,000 ÷ 1.21 = 24,793.3884…
      year(2, "30000.00", "0.826446", "24793.39", "-40000.00", "-47933.88"),
      // 30,000 ÷ 1.331 = 22,539.4440…
      year(3, "30000.00", "0.751315", "22539.44", "-10000.00", "-25394.44"),
      // 30,000 ÷ 1.4641 = 20,490.4036…
      year(4, "30000.00", "0.683013", "20490.40", "20000.00", "-4904.04"),
      // 40,000 ÷ 1.61051 = 24,836.8529…
      year(5, "40000.00", "0.620921", "24836.85", "60000.00", "19932.82"),
    ],
    // 27,272.7272 + 24,793.3884 + 22,539.4440 + 20,490.4036 + 24,836.8529 = 119,932.8161
    presentValueTotal: "119932.82",
    npv: "19932.82",
    // 119,932.8161 ÷ 100,000
    profitabilityIndex: "1.1993",
    // 3 years + 10,000 ÷ 30,000
    payback: "3.33",
    // 4 years + 4,904.0355 ÷ 24,836.8529 = 4.1974…
    discountedPayback: "4.20",
    // NPV is +3.6 at 17.225% and −20.2 at 17.235%
    irr: "17.23",
    shownPresentValueSum: "119932.81",
    roundedRowsNpv: "19932.81",
    // 25,000 + 20,833.33 + 17,361.11 + 14,467.59 + 16,075.10 − 100,000 = −6,262.86
    npvAt20: "-6262.86",
  },
};

function year(
  number: number,
  cashFlow: string,
  discountFactor: string,
  presentValue: string,
  cumulativeCashFlow: string,
  cumulativePresentValue: string,
) {
  return {
    year: number,
    cashFlow,
    discountFactor,
    presentValue,
    cumulativeCashFlow,
    cumulativePresentValue,
  };
}
