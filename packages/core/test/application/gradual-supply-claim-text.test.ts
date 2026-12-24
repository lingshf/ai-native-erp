// FAMA-95 (D1353) AC 5: MA-44's sentences word for word as the task book's Claim 渲染清单 and the
// PO's recompute script, chosen only by the claims, with every quoted figure grouped as the page
// and the demo answer group it. The facts and method sentences lead; the claim sentences follow.
import {
  type ClaimLanguage,
  type GradualSupplyInput,
  gradualSupplyClaimFigures,
  gradualSupplyClaimText,
  gradualSupplyFactsText,
  gradualSupplyMethodText,
  gradualSupplyTeaching,
} from "@erp/core/contracts/gradual-supply";
import { describe, expect, it } from "vitest";
import { contrast, figuresOf, grouped, sample } from "../support/gradual-supply.ts";

function sentences(language: ClaimLanguage, input: GradualSupplyInput) {
  const result = figuresOf(input);
  const figures = gradualSupplyClaimFigures(result, input, grouped);
  return [
    gradualSupplyFactsText(language, figures),
    gradualSupplyMethodText(language, figures),
    ...gradualSupplyClaimText(language, result.claims),
  ];
}
const claimsOf = (language: ClaimLanguage, input: GradualSupplyInput) =>
  sentences(language, input).slice(2);

describe("MA-44 sentences on the sample (make × yes)", () => {
  it("in Chinese", () => {
    expect(sentences("zh", sample)).toEqual([
      "年需要量 3,600 件，每日耗用 10.00，储存变动成本率 20.00%；自制每次生产准备成本 600.00、单位成本 3.00、日产量 50.00；外购每次订货成本 10.00、单价 4.00。",
      "自制按陆续供应模型：经济批量 3,000.00，每批送货 60.00 天，存货相关总成本 1,440.00，购置成本 10,800.00，总成本 12,240.00。外购按基本模型：经济订货量 300.00，存货相关总成本 240.00，购置成本 14,400.00，总成本 14,640.00。",
      "自制的总成本低于外购。",
      "一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    ]);
  });

  it("in English", () => {
    expect(sentences("en", sample)).toEqual([
      "Annual demand 3,600, daily usage 10.00, carrying rate 20.00%; make: setup cost 600.00 per run, unit cost 3.00, daily output 50.00; buy: order cost 10.00, unit price 4.00.",
      "Make (gradual supply): lot 3,000.00, delivered over 60.00 days, inventory cost 1,440.00, acquisition cost 10,800.00, total 12,240.00. Buy (basic model): order quantity 300.00, inventory cost 240.00, acquisition cost 14,400.00, total 14,640.00.",
      "Making costs less in total than buying.",
      "One option costs less to acquire and the other less to hold, so the totals are compared.",
    ]);
  });
});

describe("MA-44 claim sentences per value", () => {
  it.each([
    ["a", "自制的总成本低于外购。", "一个方案的购置成本与存货相关总成本都不高于另一个。"],
    [
      "b",
      "外购的总成本低于自制。",
      "一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    ],
    ["c", "外购的总成本低于自制。", "一个方案的购置成本与存货相关总成本都不高于另一个。"],
    [
      "e",
      "自制与外购的总成本相同。",
      "一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    ],
    ["f", "自制与外购的总成本相同。", "一个方案的购置成本与存货相关总成本都不高于另一个。"],
  ] as const)("%s in Chinese", (name, cheaper, tradeOff) => {
    expect(claimsOf("zh", contrast(name))).toEqual([cheaper, tradeOff]);
  });

  it.each([
    ["a", "Making costs less in total than buying.", "no"],
    ["b", "Buying costs less in total than making.", "yes"],
    ["e", "Making and buying cost the same in total.", "yes"],
    ["f", "Making and buying cost the same in total.", "no"],
  ] as const)("%s in English", (name, cheaper, tradeOff) => {
    const trade = {
      yes: "One option costs less to acquire and the other less to hold, so the totals are compared.",
      no: "One option is no higher on both acquisition and inventory cost.",
    };
    expect(claimsOf("en", contrast(name))).toEqual([cheaper, trade[tradeOff]]);
  });

  it("t: equal shown totals still say making costs less", () => {
    expect(sentences("en", contrast("t"))[1]).toContain("total 11,334.94. Buy");
    expect(claimsOf("en", contrast("t"))[0]).toBe("Making costs less in total than buying.");
  });

  it("w2: the widest inputs and figures are grouped", () => {
    expect(sentences("en", contrast("w2"))[0]).toBe(
      "Annual demand 9,999,999, daily usage 0.01, carrying rate 100.00%; make: setup cost 999,999.99 per run, unit cost 999,999.99, daily output 999,999.99; buy: order cost 999,999.99, unit price 999,999.99.",
    );
    expect(sentences("en", contrast("w2"))[1]).toContain("total 10,004,471,035,686.68.");
  });
});

describe("MA-44 teaching paragraph", () => {
  it("has the same three sentences in both languages", () => {
    expect(gradualSupplyTeaching("zh")).toEqual([
      "边送货边耗用时，最高库存 = 经济批量 × (1 − d/p)，d 为每日耗用量，p 为日产量。",
      "经济批量 = √(2KD ÷ (Kc(1 − d/p)))，存货相关总成本 = √(2KDKc(1 − d/p))，K 为每次生产准备成本，D 为年需要量，Kc 为单位储存变动成本。",
      "外购按基本模型计算；自制与外购比较购置成本与存货相关总成本之和。",
    ]);
    expect(gradualSupplyTeaching("en")).toEqual([
      "When stock arrives while it is used, peak stock = lot × (1 − d/p), with d daily usage and p daily output.",
      "Economic lot = √(2KD ÷ (Kc(1 − d/p))) and inventory cost = √(2KDKc(1 − d/p)), with K setup cost, D annual demand and Kc carrying cost per unit.",
      "Buying follows the basic model; the options are compared on acquisition plus inventory cost.",
    ]);
  });
});
