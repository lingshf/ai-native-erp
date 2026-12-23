// FAMA-93 (D1348) AC 5: MA-43's sentences word for word as the task book's Claim 渲染清单 and the
// PO's recompute script, chosen only by the claims, with every quoted figure grouped as the page
// and the demo answer group it. The facts and method sentences lead; the claim sentences follow.
import {
  type ClaimLanguage,
  type SafetyStockInput,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockFactsText,
  safetyStockMethodText,
  safetyStockTeaching,
} from "@erp/core/contracts/safety-stock";
import { ma43Contrasts as contrasts } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { figuresOf, grouped, sample } from "../support/safety-stock.ts";

function sentences(language: ClaimLanguage, input: SafetyStockInput) {
  const result = figuresOf(input);
  const figures = safetyStockClaimFigures(result, input, grouped);
  return [
    safetyStockFactsText(language, figures),
    safetyStockMethodText(language, figures),
    ...safetyStockClaimText(language, result.claims, figures),
  ];
}
const claimsOf = (language: ClaimLanguage, input: SafetyStockInput) =>
  sentences(language, input).slice(2);

describe("MA-43 sentences on the sample (positive × remaining)", () => {
  it("in Chinese", () => {
    expect(sentences("zh", sample)).toEqual([
      "年订货 12.00 次，单位缺货成本 4.00，单位年储存变动成本 3.00；交货期内需求量 80、90、100、110、120 的概率依次为 5.00%、20.00%、50.00%、20.00%、5.00%。",
      "交货期平均需求 100.00，再订货点 110.00；年缺货成本 24.00，保险储备年储存成本 30.00，合计 54.00。",
      "保险储备 10.00 时总成本最低：它的年储存成本低于它减少的年缺货成本。",
      "此时仍可能缺货，每次期望缺货量 0.50。",
    ]);
  });

  it("in English", () => {
    expect(sentences("en", sample)).toEqual([
      "Orders per year 12.00, stockout cost per unit 4.00, annual carrying cost per unit 3.00; lead-time demand 80, 90, 100, 110, 120 with probabilities 5.00%, 20.00%, 50.00%, 20.00%, 5.00%.",
      "Mean lead-time demand is 100.00 and the reorder point 110.00; annual stockout cost 24.00, safety stock carrying cost 30.00, total 54.00.",
      "Total cost is lowest with 10.00 of safety stock: its carrying cost is below the stockout cost it saves.",
      "Shortages are still possible: expected shortage per order is 0.50.",
    ]);
  });
});

describe("MA-43 claim sentences per value", () => {
  it("none × none (a) quotes no figure", () => {
    expect(claimsOf("zh", contrasts.certain.inputs)).toEqual([
      "不设保险储备时总成本最低，再订货点就是交货期平均需求。",
      "此时交货期需求超过再订货点的概率为 0，每次期望缺货量为 0。",
    ]);
    expect(claimsOf("en", contrasts.certain.inputs)).toEqual([
      "Total cost is lowest with no safety stock, so the reorder point is the mean lead-time demand.",
      "Demand then exceeds the reorder point with probability 0, so expected shortage is 0.",
    ]);
  });

  it("positive × none (b) and none × remaining (c)", () => {
    expect(claimsOf("zh", contrasts.costlyStockout.inputs)[0]).toBe(
      "保险储备 20.00 时总成本最低：它的年储存成本低于它减少的年缺货成本。",
    );
    expect(claimsOf("en", contrasts.cheapStockout.inputs)[1]).toBe(
      "Shortages are still possible: expected shortage per order is 3.00.",
    );
  });

  it("w: the widest inputs and figures are grouped", () => {
    expect(sentences("en", contrasts.widest.inputs).slice(0, 2)).toEqual([
      "Orders per year 9,999.99, stockout cost per unit 999,999.99, annual carrying cost per unit 999,999.99; lead-time demand 0, 1, 2, 3, 9,999,999 with probabilities 50.00%, 0.00%, 0.00%, 0.00%, 50.00%.",
      "Mean lead-time demand is 4,999,999.50 and the reorder point 9,999,999.00; annual stockout cost 0.00, safety stock carrying cost 4,999,999,450,000.01, total 4,999,999,450,000.01.",
    ]);
  });
});

describe("MA-43 teaching paragraph", () => {
  it("has the same three sentences in both languages", () => {
    expect(safetyStockTeaching("zh")).toEqual([
      "交货期内需求不确定时，再订货点 = 交货期平均需求 + 保险储备。",
      "年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数，保险储备的储存成本 = 保险储备 × 单位年储存变动成本。",
      "以平均需求及高于它的各需求量依次作再订货点，取两项成本合计最低者。",
    ]);
    expect(safetyStockTeaching("en")).toEqual([
      "With uncertain lead-time demand, reorder point = mean lead-time demand + safety stock.",
      "Annual stockout cost = stockout cost per unit × expected shortage per order × orders per year; carrying cost = safety stock × carrying cost per unit.",
      "The mean and each higher demand level are tried as the reorder point, and the lowest total of the two costs is taken.",
    ]);
  });
});
