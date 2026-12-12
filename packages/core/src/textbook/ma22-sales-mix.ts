// MA-22 (FAMA-53, D1174): multi-product cost-volume-profit. Products A, B and C sell in the mix
// 2 : 3 : 5 with unit contributions 40.00, 30.00 and 15.00, so one mix unit contributes W = 245.00
// on a price of S = 690.00; fixed costs of 147,000.00 break even at 600 mix units (414,000.00 of
// revenue) and a target profit of 49,000.00 needs 800 (552,000.00). Own data in the style of
// textbook examples; every expected value is a hand-calculated constant checked by an
// exact-fraction script, never computed by the system under test (D841).
import type {
  SalesMixExpectation,
  SalesMixSampleClaims,
  SalesMixSampleInputs,
  SalesMixSampleProduct,
  SalesMixScenario,
} from "./sales-mix-types.ts";

/** The sample's three products; the contrasts change one cell of them. */
export const ma22Products = [
  { price: "100.00", variableCost: "60.00", mix: "2" },
  { price: "80.00", variableCost: "50.00", mix: "3" },
  { price: "50.00", variableCost: "35.00", mix: "5" },
] as const;

export const ma22Inputs = {
  products: ma22Products,
  fixedCosts: "147000.00",
  targetProfit: "49000.00",
} as const satisfies SalesMixSampleInputs;

/** The sample with one product's cells changed (`product` counts from 1). */
export function withMa22Product(
  product: number,
  cells: Partial<SalesMixSampleProduct>,
): SalesMixSampleInputs {
  const products = ma22Products.map((row, at) => (at === product - 1 ? { ...row, ...cells } : row));
  return { ...ma22Inputs, products };
}

export const ma22SalesMix: SalesMixScenario = {
  id: "MA-22",
  title: "多产品本量利 / Sales mix break-even",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["3 Cost-Volume-Profit Analysis"] },
    { book: "renda-guanli", chapters: ["第三章 本量利分析"] },
    { book: "cpa-caiwu-chengben", chapters: ["第十五章 本量利分析"] },
  ],
  inputs: ma22Inputs,
  expected: {
    status: "calculated",
    margins: ["40.00", "30.00", "15.00"],
    compositeMargin: "245.00",
    compositePrice: "690.00",
    ratio: "35.51",
    breakEven: {
      composite: "600.00",
      units: ["1200.00", "1800.00", "3000.00"],
      revenue: "414000.00",
    },
    target: {
      composite: "800.00",
      units: ["1600.00", "2400.00", "4000.00"],
      revenue: "552000.00",
    },
    claims: {
      breakEven: "positive",
      margins: "allPositive",
      ratio: "shown",
      target: "entered",
      zeroMarginProducts: [],
      negativeMarginProducts: [],
    },
  },
};

/** The widest legal unit amount and fixed cost or target, for the widest-result contrasts. */
export const MA22_MAX_UNIT = "999999.99";
export const MA22_MAX_AMOUNT = "999999999.99";
/** The margins claims when only product C's contribution is negative. */
export const ma22NegativeC = { margins: "someNegative", negativeMarginProducts: [3] } as const;

/** A result with the sample's figures unless given; claims default to the sample's. */
export function withMa22Expected(
  figures: Partial<Omit<SalesMixExpectation, "claims">>,
  claims: Partial<SalesMixSampleClaims> = {},
): SalesMixExpectation {
  const sample = ma22SalesMix.expected;
  return { ...sample, ...figures, claims: { ...sample.claims, ...claims } };
}

/**
 * Case 10, one field error per rule: a price of three places (`invalid`), a mix of 0 and of 1,000
 * (`out_of_range`); a single product and seven are the count's `out_of_range`.
 */
export const ma22FieldErrors = {
  ...ma22Inputs,
  products: [
    { price: "1.234", variableCost: "60.00", mix: "2" },
    { price: "80.00", variableCost: "50.00", mix: "0" },
    { price: "50.00", variableCost: "35.00", mix: "1000" },
  ],
} as const satisfies SalesMixSampleInputs;
export const ma22OneProduct = {
  ...ma22Inputs,
  products: ma22Products.slice(0, 1),
} as const satisfies SalesMixSampleInputs;
export const ma22SevenProducts = {
  ...ma22Inputs,
  products: [...ma22Products, ...ma22Products, ma22Products[0]],
} as const satisfies SalesMixSampleInputs;
