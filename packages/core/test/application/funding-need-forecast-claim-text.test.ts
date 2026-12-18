// FAMA-70 (D1278) AC 4 and S75 ④ (D1288) t3: the Claim 渲染清单 row by row in Chinese and
// English, amounts grouped as the page shows them, and every reachable branch's sentences: the
// sales sentence, the reason only for decrease·need, and the financing sentence chosen by offsets.
import {
  type FundingNeedForecastClaims,
  fundingNeedForecastClaimText,
} from "@erp/core/application";
import {
  type FundingNeedForecastContrast,
  ma29Contrasts as contrasts,
  ma29FundingNeedForecast as ma29,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimText, everyBranch } from "../support/funding-need-forecast.ts";

describe("MA-29 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: FundingNeedForecastContrast["inputs"]) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("increase and need (sample): amounts grouped", () => {
    expect(both(ma29.inputs)).toEqual([
      [
        "预计销售收入比基期增加 2,000,000.00，经营资产与经营负债按销售百分比同比例增加。",
        "融资总需求 800,000.00 先由可动用的金融资产 100,000.00 和留存收益增加 360,000.00 满足，还需外部融资 340,000.00。",
      ],
      [
        "Forecast sales rise by 2,000,000.00; operating assets and spontaneous liabilities rise in proportion.",
        "Available financial assets (100,000.00) and the increase in retained earnings (360,000.00) meet part of the total financing need of 800,000.00; 340,000.00 must be raised externally.",
      ],
    ]);
  });

  it("decrease and surplus (c): ΔS and E unsigned, N signed", () => {
    expect(both(contrasts.decline.inputs)).toEqual([
      [
        "预计销售收入比基期减少 1,000,000.00，经营资产与经营负债按销售百分比同比例减少。",
        "融资总需求 -400,000.00 减去可动用的金融资产 100,000.00 和留存收益增加 270,000.00 后，资金剩余 770,000.00，无需外部融资。",
      ],
      [
        "Forecast sales fall by 1,000,000.00; operating assets and spontaneous liabilities fall in proportion.",
        "The total financing need of -400,000.00, less available financial assets (100,000.00) and the increase in retained earnings (270,000.00), leaves a surplus of 770,000.00; no external financing is needed.",
      ],
    ]);
  });

  it("none (b): F as the page echoes it, external financing 0.00", () => {
    expect(both(contrasts.exact.inputs).map((text) => text[1])).toEqual([
      "融资总需求 800,000.00 恰好由可动用的金融资产 440,000.00 和留存收益增加 360,000.00 满足，外部融资额为 0.00。",
      "Available financial assets (440,000.00) and the increase in retained earnings (360,000.00) exactly cover the total financing need of 800,000.00; external financing is 0.00.",
    ]);
  });

  it("unchanged (e): the fixed sentence, then the surplus", () => {
    expect(both(contrasts.unchanged.inputs).map((text) => text[0])).toEqual([
      "预计销售收入与基期相同，经营资产与经营负债不变。",
      "Forecast sales equal base sales; operating assets and spontaneous liabilities do not change.",
    ]);
    expect(claimText("zh", contrasts.unchanged.inputs)[1]).toContain("资金剩余 400,000.00，");
  });

  it("w2 quotes N as −M and E's floor unsigned", () => {
    const [, financing] = claimText("zh", contrasts.w2.inputs);
    expect(financing).toContain("融资总需求 -999,999,999.99 ");
    expect(financing).toContain("资金剩余 2,999,999,999.96，");
  });
});

describe("MA-29 claim sentences by branch (D1288 t3)", () => {
  const figures = {
    salesChangeSize: "ΔS",
    totalFinancingNeed: "N",
    financialAssets: "F",
    retainedEarningsIncrease: "RE",
    externalFinancingSize: "E",
  };
  const reason = {
    zh: "经营负债减少得更多，净经营资产反而增加。",
    en: "Spontaneous liabilities fall more, so net operating assets rise.",
  };
  const opening = {
    zh: {
      increase: "预计销售收入比基期增加 ΔS，",
      decrease: "预计销售收入比基期减少 ΔS，",
      unchanged: "预计销售收入与基期相同，",
    },
    en: {
      increase: "Forecast sales rise by ΔS; ",
      decrease: "Forecast sales fall by ΔS; ",
      unchanged: "Forecast sales equal base sales; ",
    },
  };
  // `present` word for word as at ec52483; `absent` as the task book's 零值措辞 table.
  const financing = {
    zh: {
      "need present":
        "融资总需求 N 先由可动用的金融资产 F 和留存收益增加 RE 满足，还需外部融资 E。",
      "need absent": "融资总需求 N 全部需外部融资。",
      "surplus present":
        "融资总需求 N 减去可动用的金融资产 F 和留存收益增加 RE 后，资金剩余 E，无需外部融资。",
      "surplus absent": "融资总需求为 N，资金剩余 E，无需外部融资。",
      "none present":
        "融资总需求 N 恰好由可动用的金融资产 F 和留存收益增加 RE 满足，外部融资额为 0.00。",
      "none absent": "融资总需求为 N，外部融资额为 0.00。",
    },
    en: {
      "need present":
        "Available financial assets (F) and the increase in retained earnings (RE) meet part of the total financing need of N; E must be raised externally.",
      "need absent": "The total financing need of N must all be raised externally.",
      "surplus present":
        "The total financing need of N, less available financial assets (F) and the increase in retained earnings (RE), leaves a surplus of E; no external financing is needed.",
      "surplus absent":
        "The total financing need of N leaves a surplus of E; no external financing is needed.",
      "none present":
        "Available financial assets (F) and the increase in retained earnings (RE) exactly cover the total financing need of N; external financing is 0.00.",
      "none absent": "The total financing need is N; external financing is 0.00.",
    },
  } as const;
  const cells = (["zh", "en"] as const).flatMap((language) =>
    everyBranch.map((branch) => [language, branch] as const),
  );

  it.each(cells)(
    "%s %s: the sales sentence, the reason only for decrease·need, the financing",
    (language, branch) => {
      const [sales, money, offsets] = branch.split(" ");
      const claims = { sales, financing: money, offsets } as FundingNeedForecastClaims;
      const text = fundingNeedForecastClaimText(language, claims, figures);
      const middle = sales === "decrease" && money === "need" ? [reason[language]] : [];
      expect(text[0]?.startsWith(opening[language][claims.sales])).toBe(true);
      expect(text.slice(1)).toEqual([
        ...middle,
        financing[language][`${claims.financing} ${claims.offsets}`],
      ]);
    },
  );

  it("c2: the reason between the fall and the need, nothing offset", () => {
    expect([
      claimText("zh", contrasts.declineNeed.inputs),
      claimText("en", contrasts.declineNeed.inputs),
    ]).toEqual([
      [
        "预计销售收入比基期减少 1,000,000.00，经营资产与经营负债按销售百分比同比例减少。",
        reason.zh,
        "融资总需求 400,000.00 全部需外部融资。",
      ],
      [
        "Forecast sales fall by 1,000,000.00; operating assets and spontaneous liabilities fall in proportion.",
        reason.en,
        "The total financing need of 400,000.00 must all be raised externally.",
      ],
    ]);
  });

  it("c4: the reason beside both offsets", () => {
    expect(claimText("zh", contrasts.declineNeedOffset.inputs).slice(1)).toEqual([
      reason.zh,
      "融资总需求 400,000.00 先由可动用的金融资产 0.00 和留存收益增加 270,000.00 满足，还需外部融资 130,000.00。",
    ]);
  });

  it("a2: the surplus without the zero offsets", () => {
    expect(claimText("en", contrasts.surplusUnoffset.inputs)[1]).toBe(
      "The total financing need of -800,000.00 leaves a surplus of 800,000.00; no external financing is needed.",
    );
  });
});
