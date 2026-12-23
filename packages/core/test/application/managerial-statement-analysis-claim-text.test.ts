// FAMA-89 (D1337) AC 3: the Claim 渲染清单 (D1253 ②) row by row in Chinese and English — the
// method sentence, the substitution sentence, every spread and mainDriver sentence — word for word
// as the task book's table, figures grouped as the page shows them, inputs quoted normalised, and
// the page's NEVER list absent from every sentence and from the teaching paragraph.
import {
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisTeaching,
} from "@erp/core/contracts/managerial-statement-analysis";
import {
  ma41Contrasts as contrasts,
  ma41ManagerialStatementAnalysis as ma41,
  withMa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimText } from "../support/managerial-statement-analysis.ts";

const NEVER =
  /分录|一定|保证|应当|建议|可持续增长|企业价值|平均余额|传统杜邦|journal|guarantee|should|recommend|sustainable growth|valuation|average balance/iu;

describe("MA-41 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: ManagerialStatementAnalysisInput) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("positive and leverage (sample): the method, substitution and claim sentences", () => {
    expect(both(ma41.inputs)).toEqual([
      [
        "上年净经营资产净利率 15.00%、税后利息率 6.00%、净财务杠杆 0.50，权益净利率 19.50%；本年依次为 14.00%、7.00%、0.80、19.60%；权益净利率变动 0.10 个百分点。",
        "连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 -1.50、-0.50、2.10 个百分点。",
        "本年经营差异率 7.00% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。",
        "三项影响中净财务杠杆变动的影响（2.10 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。",
      ],
      [
        "Prior year: RNOA 15.00%, after-tax interest rate 6.00%, leverage 0.50, ROE 19.50%; this year: 14.00%, 7.00%, 0.80, 19.60%; change 0.10 points.",
        "Chain substitution (RNOA, then the interest rate, then leverage) gives effects of -1.50, -0.50 and 2.10 points.",
        "This year's operating spread (7.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.",
        "The leverage change has the largest effect (2.10 points): ROE moved mainly with the share of debt.",
      ],
    ]);
  });

  it("operating (a), interestRate (b) and tie (c)", () => {
    expect(both(contrasts.operatingDown.inputs).map((text) => text[3])).toEqual([
      "三项影响中净经营资产净利率变动的影响（-7.50 个百分点）绝对值最大，权益净利率的变动主要来自经营。",
      "The RNOA change has the largest effect (-7.50 points): ROE moved mainly with operations.",
    ]);
    expect(both(contrasts.interestRateLeads.inputs).map((text) => text[3])).toEqual([
      "三项影响中税后利息率变动的影响（-3.00 个百分点）绝对值最大，权益净利率的变动主要来自借款成本。",
      "The interest-rate change has the largest effect (-3.00 points): ROE moved mainly with the cost of debt.",
    ]);
    expect(both(contrasts.tied.inputs).map((text) => text[3])).toEqual([
      "三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。",
      "Two or three effects share the largest size, so no single factor leads.",
    ]);
  });

  it("negative (d) and zero (h), which quotes no spread", () => {
    expect(both(contrasts.negativeOperating.inputs).map((text) => text[2])).toEqual([
      "本年经营差异率 -2.00% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。",
      "This year's operating spread (-2.00%) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE.",
    ]);
    expect(both(contrasts.zeroSpread.inputs).map((text) => text[2])).toEqual([
      "本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。",
      "This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged.",
    ]);
  });

  it("z′: the positive sentence quotes the shown 0.00%", () => {
    expect(both(contrasts.spreadJustPositive.inputs).map((text) => text[2])).toEqual([
      "本年经营差异率 0.00% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。",
      "This year's operating spread (0.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.",
    ]);
  });

  it("w: every figure grouped, with an ASCII minus", () => {
    const [zh, en] = both(contrasts.widest.inputs);
    expect(zh?.[0]).toBe(
      "上年净经营资产净利率 10,000.00%、税后利息率 0.00%、净财务杠杆 100.00，权益净利率 1,010,000.00%；本年依次为 0.00%、100.00%、100.00、-10,000.00%；权益净利率变动 -1,020,000.00 个百分点。",
    );
    expect(en?.[1]).toBe(
      "Chain substitution (RNOA, then the interest rate, then leverage) gives effects of -1,010,000.00, -10,000.00 and 0.00 points.",
    );
  });

  it("inputs are quoted normalised: S1 07560000 and I1 84000.0 read as the sample", () => {
    const spelled = withMa41({ currentRevenue: "07560000", currentInterest: " 84000.0 " });
    expect(both(spelled)).toEqual(both(ma41.inputs));
  });

  it("the teaching paragraph's three sentences, word for word", () => {
    expect(managerialStatementAnalysisTeaching("zh")).toEqual([
      "管理用财务报表把资产、负债分为经营与金融两类，净经营资产 = 净负债 + 股东权益。",
      "权益净利率 = 净经营资产净利率 + 经营差异率 × 净财务杠杆，经营差异率为正时借款提高权益净利率。",
      "连环替代法按固定顺序逐项替换，各项影响之和等于权益净利率的变动。",
    ]);
    expect(managerialStatementAnalysisTeaching("en")).toEqual([
      "Managerial statements split items into operating and financial ones: NOA = net debt + equity.",
      "ROE = RNOA + operating spread × leverage; with a positive spread, debt raises ROE.",
      "Chain substitution swaps one factor at a time; the effects sum to the change in ROE.",
    ]);
  });

  it("no sentence of the sample or any contrast says a word of the NEVER list", () => {
    const inputs = [ma41.inputs, ...Object.values(contrasts).map((example) => example.inputs)];
    const texts = inputs.flatMap(both).flat();
    texts.push(
      ...managerialStatementAnalysisTeaching("zh"),
      ...managerialStatementAnalysisTeaching("en"),
    );
    for (const text of texts) expect(text).not.toMatch(NEVER);
  });
});
