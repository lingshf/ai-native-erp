// FAMA-91 (D1341) AC 5: MA-42's sentences word for word as the task book's Claim 渲染清单 and the
// PO's recompute script, chosen only by the claims, with every quoted figure grouped as the page
// and the demo answer group it. The facts and method sentences lead; the claim sentences follow.
import {
  type ClaimLanguage,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingFactsText,
  workingCapitalFinancingMethodText,
  workingCapitalFinancingTeaching,
} from "@erp/core/contracts/working-capital-financing";
import { describe, expect, it } from "vitest";
import { figuresOf, grouped, sample, variant } from "../support/working-capital-financing.ts";

function sentences(language: ClaimLanguage, input: WorkingCapitalFinancingInput) {
  const result = figuresOf(input);
  const figures = workingCapitalFinancingClaimFigures(result, input, grouped);
  return [
    workingCapitalFinancingFactsText(language, figures),
    workingCapitalFinancingMethodText(language, figures),
    ...workingCapitalFinancingClaimText(language, result.claims, figures),
  ];
}

describe("MA-42 sentences on the sample (conservative × some)", () => {
  it("in Chinese", () => {
    expect(sentences("zh", sample)).toEqual([
      "长期资产 5,000,000.00，稳定性流动资产 2,000,000.00，波动性流动资产（高峰）3,000,000.00；股东权益 4,000,000.00，长期债务 2,500,000.00，经营性流动负债 1,000,000.00。",
      "长期资金来源 7,500,000.00；低谷易变现率 1.25，高峰易变现率 0.50。",
      "低谷易变现率 1.25 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 500,000.00，属于保守型筹资策略。",
      "高峰时经营性资产超出长期资金的 2,500,000.00 靠临时性负债支持。",
    ]);
  });

  it("in English", () => {
    expect(sentences("en", sample)).toEqual([
      "Long-term assets 5,000,000.00, permanent current assets 2,000,000.00, temporary current assets at the peak 3,000,000.00; equity 4,000,000.00, long-term debt 2,500,000.00, spontaneous current liabilities 1,000,000.00.",
      "Long-term sources 7,500,000.00; the long-term funding ratio is 1.25 at the trough and 0.50 at the peak.",
      "The trough ratio 1.25 is above 1: long-term sources also fund part of the temporary current assets, leaving 500,000.00 idle at the trough, a conservative strategy.",
      "At the peak, temporary debt funds the 2,500,000.00 of operating assets beyond long-term sources.",
    ]);
  });
});

describe("MA-42 claim sentences per value", () => {
  const claimsOf = (language: ClaimLanguage, input: WorkingCapitalFinancingInput) =>
    sentences(language, input).slice(2);

  it("matching (a) quotes no ratio; none (c) quotes no debt", () => {
    expect(claimsOf("zh", variant({ equity: "3500000" }))[0]).toBe(
      "低谷易变现率等于 1：长期资金恰好支持长期资产与稳定性流动资产，属于配合型筹资策略。",
    );
    expect(claimsOf("en", variant({ equity: "3500000" }))[0]).toBe(
      "The trough ratio is 1: long-term sources exactly fund long-term assets and permanent current assets, a matching strategy.",
    );
    expect(claimsOf("zh", variant({ volatileCurrentAssets: "500000" }))[1]).toBe(
      "高峰时长期资金仍足以支持全部经营性资产，不需要临时性负债。",
    );
    expect(claimsOf("en", variant({ volatileCurrentAssets: "500000" }))[1]).toBe(
      "Even at the peak, long-term sources fund all operating assets, so no temporary debt is needed.",
    );
  });

  it("aggressive (b) quotes the trough ratio and its temporary debt", () => {
    const b = variant({ equity: "3000000" });
    expect(claimsOf("zh", b)).toEqual([
      "低谷易变现率 0.75 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 500,000.00，属于激进型筹资策略。",
      "高峰时经营性资产超出长期资金的 3,500,000.00 靠临时性负债支持。",
    ]);
    expect(claimsOf("en", b)[0]).toBe(
      "The trough ratio 0.75 is below 1: temporary debt funds part of the permanent current assets, with 500,000.00 of it at the trough, an aggressive strategy.",
    );
  });

  it("z″: an exact ratio below 1 that shows 1.00 still says it is below 1", () => {
    expect(claimsOf("zh", variant({ equity: "3499999.99" }))[0]).toMatch(
      /^低谷易变现率 1\.00 小于 1/u,
    );
  });
});

describe("MA-42 teaching paragraph", () => {
  it("has the same three sentences in both languages", () => {
    expect(workingCapitalFinancingTeaching("zh")).toEqual([
      "流动资产按需求是否随季节变化分为稳定性流动资产与波动性流动资产，资金来源分为长期资金与临时性负债。",
      "易变现率 =（股东权益 + 长期债务 + 经营性流动负债 − 长期资产）÷ 经营性流动资产。",
      "低谷时易变现率等于 1 为配合型，大于 1 为保守型，小于 1 为激进型。",
    ]);
    expect(workingCapitalFinancingTeaching("en")).toEqual([
      "Current assets split into permanent and seasonal (temporary) parts; funding splits into long-term sources and temporary debt.",
      "Long-term funding ratio = (equity + long-term debt + spontaneous current liabilities − long-term assets) ÷ operating current assets.",
      "At the trough, a ratio of 1 means a matching strategy, above 1 conservative and below 1 aggressive.",
    ]);
  });
});
