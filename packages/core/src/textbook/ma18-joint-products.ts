// MA-18 (FAMA-44, D1130): joint cost allocation and the sell-or-process-further decision. A joint
// cost of 120,000.00 yields product A (6,000 units at 20.00; 30,000.00 more processing sells
// at 28.00) and product B (4,000 units at 15.00, not processed). Physical units, sales value and
// net realisable value give A 72,000.00, 80,000.00 and 83,636.36; processing A earns 18,000.00
// more whatever the split. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant, never computed by the system under test (D841).
import type {
  JointDecisionExpectation,
  JointProductExpectation,
  JointProductSample,
  JointProductsSampleInputs,
  JointProductsScenario,
} from "./joint-products-types.ts";

/** One product as typed; omit the last two for a product sold at split-off. */
export const product = (
  quantity: string,
  splitPrice: string,
  cost = "",
  finalPrice = "",
): JointProductSample => ({
  quantity,
  splitPrice,
  further: cost === "" && finalPrice === "" ? null : { cost, finalPrice },
});

/** One expected product as numbered (J1…); `further` is [cost, final price] or null. */
export const echo = (
  seq: number,
  [quantity, splitPrice, salesValue]: readonly [string, string, string],
  further: readonly [string, string] | null,
  nrv: string,
): JointProductExpectation => ({
  seq,
  quantity,
  splitPrice,
  salesValue,
  further: further ? { cost: further[0], finalPrice: further[1] } : null,
  nrv,
});

export const decision = (
  seq: number,
  increment: string,
  choice: JointDecisionExpectation["choice"],
): JointDecisionExpectation => ({ seq, increment, choice });

/** The sample's two products, also reused by the contrasts. */
export const ma18ProductA = product("6000", "20.00", "30000.00", "28.00");
export const ma18ProductB = product("4000", "15.00");
/** A and B as expected in every contrast that keeps their numbers. */
export const ma18EchoA = echo(
  1,
  ["6000", "20.00", "120000.00"],
  ["30000.00", "28.00"],
  "138000.00",
);
export const ma18EchoB = echo(2, ["4000", "15.00", "60000.00"], null, "60000.00");

export const ma18Inputs: JointProductsSampleInputs = {
  jointCost: "120000.00",
  products: [ma18ProductA, ma18ProductB],
};

export const ma18JointProducts: JointProductsScenario = {
  id: "MA-18",
  title: "联产品成本分配 / Joint product costing",
  source: "自编，仿教材例题风格",
  references: [
    { book: "renda-guanli", chapters: ["产品成本计算"] },
    { book: "cpa-caiwu-chengben", chapters: ["产品成本计算"] },
  ],
  names: { zh: ["甲产品", "乙产品"], en: ["Product A", "Product B"] },
  inputs: ma18Inputs,
  expected: {
    status: "ok",
    jointCost: "120000.00",
    products: [ma18EchoA, ma18EchoB],
    // 120,000 by 6,000 : 4,000.
    physical: ["72000.00", "48000.00"],
    // 120,000 by 120,000 : 60,000.
    salesValue: ["80000.00", "40000.00"],
    // 120,000 × 138 / 198 = 83,636.363… and × 60 / 198 = 36,363.636…; the cent goes to B.
    netRealisable: ["83636.36", "36363.64"],
    same: { physicalSales: false, salesNrv: false, physicalNrv: false },
    // 6,000 × 28 − 30,000 − 120,000.
    decisions: [decision(1, "18000.00", "process")],
    unitCosts: {
      physical: ["12.00", "12.00"],
      salesValue: ["13.33", "10.00"],
      netRealisable: ["13.94", "9.09"],
    },
  },
};
