// MA-2 (FAMA §4): standard cost variances of one product, plus the rounding example. Own data in
// the style of textbook examples; every expected value is a hand-calculated constant, never
// computed by the system under test.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

type Amounts<K extends string> = { readonly [key in K]: string };
type Line = { readonly role: string; readonly debit: string; readonly credit: string };

/** A variance case: inputs as decimal strings, expectations at two places. */
export interface StandardCostCase {
  readonly inputs: Amounts<
    | "units"
    | "standardQuantity"
    | "standardPrice"
    | "actualQuantity"
    | "actualPrice"
    | "standardHours"
    | "standardRate"
    | "actualHours"
    | "actualRate"
  >;
  readonly expected: {
    readonly standard: Amounts<"materials" | "labour" | "total">;
    readonly actual: Amounts<"materials" | "labour" | "total">;
    readonly variances: Amounts<
      "materialsPrice" | "materialsQuantity" | "labourRate" | "labourEfficiency"
    >;
    /** The entry lines in order; zero lines are left out. */
    readonly lines: readonly Line[];
    readonly total: string;
  };
}
export interface StandardCostScenario extends StandardCostCase {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

export const ma2StandardCost: StandardCostScenario = {
  id: "MA-2",
  title: "木制收纳盒：标准成本差异 / Wooden storage box: standard cost variances",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["8 Standard Costs and Variances"] },
    { book: "renda-guanli", chapters: ["标准成本控制"] },
    { book: "cpa-caiwu-chengben", chapters: ["标准成本法"] },
  ],
  inputs: {
    units: "1000",
    standardQuantity: "2",
    standardPrice: "15",
    actualQuantity: "2100",
    actualPrice: "14.5",
    standardHours: "0.5",
    standardRate: "40",
    actualHours: "520",
    actualRate: "41",
  },
  expected: {
    // 1,000 × 2 × 15; 1,000 × 0.5 × 40
    standard: { materials: "30000.00", labour: "20000.00", total: "50000.00" },
    // 2,100 × 14.5; 520 × 41
    actual: { materials: "30450.00", labour: "21320.00", total: "51770.00" },
    variances: {
      // 30,450 − 30,000 − 1,500
      materialsPrice: "-1050.00",
      // (2,100 − 2,000) × 15
      materialsQuantity: "1500.00",
      // 21,320 − 20,000 − 800
      labourRate: "520.00",
      // (520 − 500) × 40
      labourEfficiency: "800.00",
    },
    lines: [
      { role: "productionCost", debit: "50000.00", credit: "0.00" },
      { role: "materialsPrice", debit: "0.00", credit: "1050.00" },
      { role: "materialsQuantity", debit: "1500.00", credit: "0.00" },
      { role: "labourRate", debit: "520.00", credit: "0.00" },
      { role: "labourEfficiency", debit: "800.00", credit: "0.00" },
      { role: "materials", debit: "0.00", credit: "30450.00" },
      { role: "wages", debit: "0.00", credit: "21320.00" },
    ],
    // 50,000 + 1,500 + 520 + 800 = 1,050 + 30,450 + 21,320
    total: "52820.00",
  },
};

/** The rounding example of FAMA §4: a company with two places. */
export const ma2Rounding: StandardCostCase = {
  inputs: {
    units: "1",
    standardQuantity: "1",
    standardPrice: "0.005",
    actualQuantity: "2",
    actualPrice: "0.005",
    standardHours: "1",
    standardRate: "1",
    actualHours: "1",
    actualRate: "1",
  },
  expected: {
    // 0.005 → 0.01; 1 × 1.00
    standard: { materials: "0.01", labour: "1.00", total: "1.01" },
    // 2 × 0.005 = 0.01; 1 × 1.00
    actual: { materials: "0.01", labour: "1.00", total: "1.01" },
    variances: {
      // 0.01 − 0.01 − 0.01
      materialsPrice: "-0.01",
      // (2 − 1) × 0.005 = 0.005 → 0.01
      materialsQuantity: "0.01",
      labourRate: "0.00",
      labourEfficiency: "0.00",
    },
    lines: [
      { role: "productionCost", debit: "1.01", credit: "0.00" },
      { role: "materialsPrice", debit: "0.00", credit: "0.01" },
      { role: "materialsQuantity", debit: "0.01", credit: "0.00" },
      { role: "materials", debit: "0.00", credit: "0.01" },
      { role: "wages", debit: "0.00", credit: "1.00" },
    ],
    total: "1.02",
  },
};
