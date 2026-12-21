// FAMA-76 (D1310): shared helpers for MA-33's core tests — the sample and the task book's contrast
// cases as literals (kept apart from the textbook module so these tests check it independently),
// the page's calculation of a wire input, its field issues as "field code", the D990 cell (the two
// claims) and the claim sentences with digits grouped and TP normalised as the page shows them.
import {
  calculateProductPricing,
  type ProductPricingFigures,
  type ProductPricingInput,
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingFieldText,
} from "@erp/core/contracts/product-pricing";

/** The sample MA-33 as typed. */
export const sampleInput: ProductPricingInput = {
  directMaterials: "60.00",
  directLabour: "30.00",
  variableOverhead: "10.00",
  fixedOverhead: "400000.00",
  quantity: "10000",
  fullCostMarkup: "30.00",
  variableCostMarkup: "70.00",
  targetPrice: "175.00",
  targetMargin: "25.00",
};

/** The sample with some fields changed. */
export const withSample = (changes: Partial<ProductPricingInput>): ProductPricingInput => ({
  ...sampleInput,
  ...changes,
});

/** One row of the task book's tables: the changes, VMC / FOHu / UMC / P1 / P2 / TP / TPr / TC / gap
 * as the book prints them (grouped) and the claims "gap fullPrice". */
export interface ProductPricingCase {
  readonly changes: Partial<ProductPricingInput>;
  readonly rows: readonly string[];
  readonly cell: string;
}

const most = "999999.99";
const zeroCosts = { directLabour: "0", variableOverhead: "0", fixedOverhead: "0" };

/** 样例 MA-33 and 对照用例 a–e, t1–t3, w1–w3 and n4, values exactly as the book's tables. */
export const productPricingCases = {
  sample: {
    changes: {},
    rows: ["100.00", "40.00", "140.00", "182.00", "170.00", "175.00", "43.75", "131.25", "8.75"],
    cell: "aboveTarget aboveMarket",
  },
  a: {
    changes: { fullCostMarkup: "20" },
    rows: ["100.00", "40.00", "140.00", "168.00", "170.00", "175.00", "43.75", "131.25", "8.75"],
    cell: "aboveTarget notAboveMarket",
  },
  b: {
    changes: { targetMargin: "20" },
    rows: ["100.00", "40.00", "140.00", "182.00", "170.00", "175.00", "35.00", "140.00", "0.00"],
    cell: "withinTarget aboveMarket",
  },
  c: {
    changes: { targetMargin: "20", fullCostMarkup: "25" },
    rows: ["100.00", "40.00", "140.00", "175.00", "170.00", "175.00", "35.00", "140.00", "0.00"],
    cell: "withinTarget notAboveMarket",
  },
  d: {
    changes: { quantity: "8000" },
    rows: ["100.00", "50.00", "150.00", "195.00", "170.00", "175.00", "43.75", "131.25", "18.75"],
    cell: "aboveTarget aboveMarket",
  },
  e: {
    changes: { fixedOverhead: "0" },
    rows: ["100.00", "0.00", "100.00", "130.00", "170.00", "175.00", "43.75", "131.25", "-31.25"],
    cell: "withinTarget notAboveMarket",
  },
  t1: {
    changes: { fixedOverhead: "0.01", quantity: "2" },
    rows: ["100.00", "0.01", "100.01", "130.01", "170.00", "175.00", "43.75", "131.25", "-31.24"],
    cell: "withinTarget notAboveMarket",
  },
  t2: {
    changes: {
      ...zeroCosts,
      directMaterials: "0.10",
      fullCostMarkup: "5",
      variableCostMarkup: "5",
    },
    rows: ["0.10", "0.00", "0.10", "0.11", "0.11", "175.00", "43.75", "131.25", "-131.15"],
    cell: "withinTarget notAboveMarket",
  },
  t3: {
    changes: { targetPrice: "0.10", targetMargin: "5" },
    rows: ["100.00", "40.00", "140.00", "182.00", "170.00", "0.10", "0.01", "0.09", "139.91"],
    cell: "aboveTarget aboveMarket",
  },
  w1: {
    changes: {
      directMaterials: most,
      directLabour: most,
      variableOverhead: most,
      fixedOverhead: "999999999.99",
      quantity: "1",
      fullCostMarkup: "500",
      variableCostMarkup: "1000",
      targetPrice: "9999999.99",
      targetMargin: "0",
    },
    rows: [
      "2,999,999.97",
      "999,999,999.99",
      "1,002,999,999.96",
      "6,017,999,999.76",
      "32,999,999.67",
      "9,999,999.99",
      "0.00",
      "9,999,999.99",
      "992,999,999.97",
    ],
    cell: "aboveTarget aboveMarket",
  },
  w2: {
    changes: {
      ...zeroCosts,
      directMaterials: "0.01",
      fullCostMarkup: "0",
      variableCostMarkup: "0",
      targetPrice: "9999999.99",
      targetMargin: "0",
    },
    rows: [
      "0.01",
      "0.00",
      "0.01",
      "0.01",
      "0.01",
      "9,999,999.99",
      "0.00",
      "9,999,999.99",
      "-9,999,999.98",
    ],
    cell: "withinTarget notAboveMarket",
  },
  w3: {
    changes: { targetMargin: "99.99" },
    rows: ["100.00", "40.00", "140.00", "182.00", "170.00", "175.00", "174.98", "0.02", "139.98"],
    cell: "aboveTarget aboveMarket",
  },
  n4: {
    changes: {
      targetMargin: "0",
      fullCostMarkup: "0",
      variableCostMarkup: "0",
      fixedOverhead: "0",
    },
    rows: ["100.00", "0.00", "100.00", "100.00", "100.00", "175.00", "0.00", "175.00", "-75.00"],
    cell: "withinTarget notAboveMarket",
  },
} as const satisfies Record<string, ProductPricingCase>;

export type ProductPricingCaseName = keyof typeof productPricingCases;
/** A case's full input. */
export const inputOf = (name: ProductPricingCaseName) =>
  withSample(productPricingCases[name].changes);

/** The figures of a valid input. */
export function figuresOf(input: ProductPricingInput): ProductPricingFigures {
  const result = calculateProductPricing(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code"; empty when valid. */
export function codesOf(input: Partial<ProductPricingInput>): string[] {
  const result = calculateProductPricing(input as ProductPricingInput);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const cellOf = (input: ProductPricingInput) => {
  const { gap, fullPrice } = figuresOf(input).claims;
  return `${gap} ${fullPrice}`;
};

/** The four D990 cells (D1310 ⑤): gap × fullPrice, all reachable. */
export const everyCell = ["aboveTarget", "withinTarget"].flatMap((gap) =>
  ["aboveMarket", "notAboveMarket"].map((fullPrice) => `${gap} ${fullPrice}`),
);

/** "-9999999.98" → "-9,999,999.98", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** The nine rows of a valid input in the book's order, TP as the page echoes it, grouped. */
export function rowsOf(input: ProductPricingInput): string[] {
  const f = figuresOf(input);
  const targetPrice = productPricingFieldText("targetPrice", input.targetPrice);
  return [
    f.unitVariableCost,
    f.unitFixedOverhead,
    f.unitManufacturingCost,
    f.fullCostPlusPrice,
    f.variableCostPlusPrice,
    targetPrice,
    f.unitTargetProfit,
    f.targetCost,
    f.costGap,
  ].map(grouped);
}

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped and TP as the page echoes it. */
export function claimText(language: Language, input: ProductPricingInput) {
  const figures = figuresOf(input);
  const targetPrice = productPricingFieldText("targetPrice", input.targetPrice);
  return productPricingClaimText(
    language,
    figures.claims,
    productPricingClaimFigures(figures, targetPrice, grouped),
  );
}
