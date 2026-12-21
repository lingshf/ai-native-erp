// FAMA-76 (D1310) AC 1, 2 and 3: MA-33's sample and contrasts a–e, t1–t3, w1–w3 and n4 to the 0.01
// in all nine rows and both claims (each title names the mistake its case catches), the table's
// identities, P1 marked up from the rounded UMC, the three half cents rounded away from zero, a
// fixed witness for each of the four claim cells and the two claim boundaries, the Claim 渲染清单
// row by row in Chinese and English, and the three teaching sentences.
import { productPricingTeaching } from "@erp/core/contracts/product-pricing";
import { productPricingClaims } from "@erp/core/contracts/product-pricing-claims";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  claimText,
  everyCell,
  figuresOf,
  inputOf,
  type ProductPricingCaseName,
  productPricingCases,
  rowsOf,
} from "../support/product-pricing.ts";

const guards: Record<ProductPricingCaseName, string> = {
  sample: "sample: UMC 140.00 against TC 131.25, P1 182.00 against TP 175.00",
  a: "a: m1 = 20 brings P1 below TP",
  b: "b: tm = 20 makes the gap exactly 0",
  c: "c: tm = 20, m1 = 25 makes P1 exactly TP",
  d: "d: Q = 8000 raises FOHu to 50.00",
  e: "e: FOH = 0 gives a negative gap",
  t1: "t1: FOHu of half a cent rounds up to 0.01",
  t2: "t2: P1 and P2 of 0.105 round up to 0.11",
  t3: "t3: TPr of half a cent rounds up to 0.01",
  w1: "w1: the widest rows, P1 16 characters",
  w2: "w2: the most negative gap",
  w3: "w3: tm = 99.99 leaves TC at 0.02",
  n4: "n4: no markups and no margin — UMC = P1 = P2 = VMC, TC = TP",
};
const names = Object.keys(productPricingCases) as ProductPricingCaseName[];
const cases = names.map((name) => [guards[name], name] as const);
const cents = (text: string) => BigInt(text.replace(".", ""));

describe("MA-33 product pricing", () => {
  it.each(cases)("%s: all nine rows as the book prints them", (_, name) => {
    expect(rowsOf(inputOf(name))).toEqual(productPricingCases[name].rows);
  });

  it.each(cases)("%s: both claims as the book's table", (_, name) => {
    expect(cellOf(inputOf(name))).toBe(productPricingCases[name].cell);
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(inputOf("sample")))).toEqual([
      "status",
      "unitVariableCost",
      "unitFixedOverhead",
      "unitManufacturingCost",
      "fullCostPlusPrice",
      "variableCostPlusPrice",
      "unitTargetProfit",
      "targetCost",
      "costGap",
      "claims",
    ]);
  });

  it.each(cases)("%s: UMC = VMC + FOHu, TC = TP − TPr, gap = UMC − TC", (_, name) => {
    const [vmc, fohu, umc, , , tp, tpr, tc, gap] = rowsOf(inputOf(name)).map((row) =>
      cents(row.replaceAll(",", "")),
    ) as bigint[];
    expect([vmc + fohu, tp - tpr, umc - tc]).toEqual([umc, tc, gap]);
  });

  it("P1 marks up the rounded UMC: t1's 100.01 × 1.30 = 130.013 → 130.01", () => {
    const t1 = figuresOf(inputOf("t1"));
    expect([t1.unitManufacturingCost, t1.fullCostPlusPrice]).toEqual(["100.01", "130.01"]);
  });

  it("t1–t3: each half cent rounds away from zero", () => {
    expect(figuresOf(inputOf("t1")).unitFixedOverhead).toBe("0.01");
    const t2 = figuresOf(inputOf("t2"));
    expect([t2.fullCostPlusPrice, t2.variableCostPlusPrice]).toEqual(["0.11", "0.11"]);
    expect(figuresOf(inputOf("t3")).unitTargetProfit).toBe("0.01");
  });

  it("fixed witnesses cover all four claim cells", () => {
    const witnesses = ["sample", "a", "b", "c"] as const;
    expect(witnesses.map((name) => cellOf(inputOf(name)))).toEqual(everyCell);
  });

  it("the claim boundaries: gap = 0 is withinTarget, P1 = TP is notAboveMarket", () => {
    const tie = { costGap: 0n, fullCostPlusPrice: 17_500n, targetPrice: 17_500n };
    expect(productPricingClaims(tie)).toEqual({ gap: "withinTarget", fullPrice: "notAboveMarket" });
    expect(productPricingClaims({ ...tie, costGap: 1n, fullCostPlusPrice: 17_501n })).toEqual({
      gap: "aboveTarget",
      fullPrice: "aboveMarket",
    });
    expect(cellOf(inputOf("b"))).toBe("withinTarget aboveMarket");
    expect(cellOf(inputOf("c"))).toBe("withinTarget notAboveMarket");
  });
});

describe("MA-33 Claim 渲染清单 (D1253 ②)", () => {
  const both = (name: ProductPricingCaseName) => [
    claimText("zh", inputOf(name)),
    claimText("en", inputOf(name)),
  ];

  it("aboveTarget and aboveMarket (sample), then the detail sentence", () => {
    expect(both("sample")).toEqual([
      [
        "单位制造成本 140.00 高于目标成本 131.25，要降低 8.75 才能达到目标利润。",
        "完全成本加成价格 182.00 高于目标价格 175.00。",
        "单位变动成本 100.00，变动成本加成价格 170.00。",
      ],
      [
        "The unit manufacturing cost of 140.00 is above the target cost of 131.25, so it must fall by 8.75 to reach the target profit.",
        "The full-cost-plus price of 182.00 is above the target price of 175.00.",
        "Unit variable cost 100.00; variable-cost-plus price 170.00.",
      ],
    ]);
  });

  it("withinTarget and notAboveMarket (c)", () => {
    expect(both("c")).toEqual([
      [
        "单位制造成本 140.00 不高于目标成本 140.00，按目标价格能达到目标利润。",
        "完全成本加成价格 175.00 不高于目标价格 175.00。",
        "单位变动成本 100.00，变动成本加成价格 170.00。",
      ],
      [
        "The unit manufacturing cost of 140.00 is not above the target cost of 140.00, so the target price earns the target profit.",
        "The full-cost-plus price of 175.00 is not above the target price of 175.00.",
        "Unit variable cost 100.00; variable-cost-plus price 170.00.",
      ],
    ]);
  });

  it("w1 groups every amount; t3 quotes TP as two places", () => {
    expect(claimText("zh", inputOf("w1"))).toEqual([
      "单位制造成本 1,002,999,999.96 高于目标成本 9,999,999.99，要降低 992,999,999.97 才能达到目标利润。",
      "完全成本加成价格 6,017,999,999.76 高于目标价格 9,999,999.99。",
      "单位变动成本 2,999,999.97，变动成本加成价格 32,999,999.67。",
    ]);
    expect(claimText("en", inputOf("t3"))[1]).toBe(
      "The full-cost-plus price of 182.00 is above the target price of 0.10.",
    );
  });
});

describe("MA-33 teaching paragraph", () => {
  it("three sentences in each language, as the book's table", () => {
    expect(productPricingTeaching("zh")).toEqual([
      "完全成本加成法以单位制造成本为基数加成定价，加成要弥补销售和管理费用并提供利润。",
      "变动成本加成法以单位变动成本为基数加成定价，加成要弥补全部固定成本并提供利润。",
      "目标成本法从市场可接受的目标价格出发，减去目标利润得到目标成本，单位成本高于目标成本的部分就是要降低的成本。",
    ]);
    expect(productPricingTeaching("en")).toEqual([
      "Full-cost-plus pricing adds a markup to unit manufacturing cost; the markup must cover selling and administrative costs and give a profit.",
      "Variable-cost-plus pricing adds a markup to unit variable cost; the markup must cover all fixed costs and give a profit.",
      "Target costing starts from the price the market will accept and deducts the target profit to get the target cost; any unit cost above it must be cut.",
    ]);
  });
});
