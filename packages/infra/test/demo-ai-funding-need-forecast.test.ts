import {
  type AiInterpretContext,
  aiInterpretLimits,
  type FundingNeedForecastInput,
} from "@erp/core/application";
import { ma29Contrasts as cases, ma29FundingNeedForecast as ma29 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  branchOf,
  everyBranch,
  randomOnlyBranch,
} from "../../core/test/support/funding-need-forecast.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  fundingNeedForecastContext,
  NEVER,
} from "./support/demo-answer-cases-funding-need-forecast.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/funding-need-forecast-claim-patterns.ts";

// FAMA-70 (D1278) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s74-funding-need-forecast.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: FundingNeedForecastInput, teaching = true) =>
  demoInterpretAnswer({
    ...fundingNeedForecastContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: FundingNeedForecastInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma29.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, FundingNeedForecastInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "销售百分比法假设经营资产和经营负债与销售收入保持稳定的百分比，融资总需求等于净经营资产的增加。",
    "融资总需求先由可动用的金融资产和留存收益增加满足，不足部分才需要外部融资。",
    "留存收益增加等于预计销售收入乘以预计销售净利率，再乘以（1 − 股利支付率）。",
  ],
  en: [
    "Percentage of sales: operating assets and spontaneous liabilities keep a stable share of sales, and the total financing need is the rise in net operating assets.",
    "Available financial assets and the increase in retained earnings meet it first; only the rest is raised externally.",
    "Retained earnings rise by forecast sales × net profit margin × (1 − payout ratio).",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1278 D990, D1288 ⑤): each typed amount,
 * ΔS, F and RE at M (14 characters), each ratio at 100.00, ΔA and ΔL at −M (15), N at −M for a
 * surplus and M otherwise, and |E| at 2,999,999,999.96 (16) for a surplus but at most N (M) for a
 * need, under each of the fourteen branches. With offsets absent F = RE = 0 and |E| = |N|.
 */
const M = "999999999.99";
const widestInput = {
  baseSales: M,
  forecastSales: M,
  operatingAssets: M,
  operatingLiabilities: M,
  netProfitMargin: "100.00",
  payoutRatio: "100.00",
  financialAssets: M,
};
const widestExternal = { need: M, surplus: "-2999999999.96", none: "0.00" } as const;
function widestContext(branch: string) {
  const [sales, financing, offsets] = branch.split(" ") as [
    never,
    keyof typeof widestExternal,
    never,
  ];
  const need = financing === "surplus" ? `-${M}` : M;
  const offset = offsets === "absent" ? "0.00" : M;
  const result = {
    salesChange: M,
    operatingAssetIncrease: `-${M}`,
    operatingLiabilityIncrease: `-${M}`,
    totalFinancingNeed: need,
    retainedEarningsIncrease: offset,
    externalFinancing: offsets === "absent" ? need : widestExternal[financing],
    claims: { sales, financing, offsets },
  };
  return { input: { ...widestInput, financialAssets: offset }, result };
}
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const context = {
    scope: "fundingNeedForecast",
    language,
    teaching: teachingOn,
    ...widestContext(branch),
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the fourteen branches. */
function fundingNeedForecastStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false])
      bounds[`${language}${teachingOn ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teachingOn, branch)),
      );
  return bounds;
}

describe("demoFundingNeedForecast", () => {
  it("the sample: facts, claims, operating changes, then the teaching paragraph", () => {
    const zh = answer("zh", ma29.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expectInOrder(zh, [
      "基期销售收入 10,000,000.00，预计销售收入 12,000,000.00；经营资产 6,000,000.00，经营负债 2,000,000.00；预计销售净利率 5.00%，股利支付率 40.00%，可动用的金融资产 100,000.00。",
      "预计销售收入比基期增加 2,000,000.00，经营资产与经营负债按销售百分比同比例增加。",
      "融资总需求 800,000.00 先由可动用的金融资产 100,000.00 和留存收益增加 360,000.00 满足，还需外部融资 340,000.00。",
      "经营资产变动 1,200,000.00，经营负债变动 400,000.00。",
      "管理会计原理：",
      ...teaching.zh,
      "本页只计算，不记账。",
    ]);
    expectInOrder(answer("en", ma29.inputs), [
      "Base sales 10,000,000.00, forecast sales 12,000,000.00; operating assets 6,000,000.00, spontaneous liabilities 2,000,000.00; net profit margin 5.00%, payout ratio 40.00%, available financial assets 100,000.00.",
      "Forecast sales rise by 2,000,000.00; operating assets and spontaneous liabilities rise in proportion.",
      "Available financial assets (100,000.00) and the increase in retained earnings (360,000.00) meet part of the total financing need of 800,000.00; 340,000.00 must be raised externally.",
      "Operating assets change by 1,200,000.00, spontaneous liabilities by 400,000.00.",
      "Management accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
  });

  it("c quotes the fall and the surplus unsigned, and N, ΔA and ΔL signed", () => {
    const zh = answer("zh", cases.decline.inputs);
    expect(zh).toContain("预计销售收入比基期减少 1,000,000.00，");
    expect(zh).toContain(
      "融资总需求 \u2212400,000.00 减去可动用的金融资产 100,000.00 和留存收益增加 270,000.00 后，资金剩余 770,000.00，无需外部融资。",
    );
    expect(zh).toContain("经营资产变动 \u2212600,000.00，经营负债变动 \u2212200,000.00。");
    expect(zh).not.toContain("\u22121,000,000.00");
    expect(zh).not.toContain("\u2212770,000.00");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = fundingNeedForecastContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma29.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma29.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma29.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.exact.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = fundingNeedForecastStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-29 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-s75-fama70-wording.py), the widest at decrease·need·present.
    expect(bounds).toEqual({ "zh+principles": 521, zh: 379, "en+principles": 1175, en: 760 });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover every reachable branch a contrast witnesses", () => {
    const entry = searchEntries.find(({ scope }) => scope === "fundingNeedForecast");
    if (!entry?.claim) throw new Error("fundingNeedForecast is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as FundingNeedForecastInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    // decrease·none·present has no fixed contrast (D1288); the structural bound above covers it.
    expect(branches).toEqual(everyBranch.filter((branch) => branch !== randomOnlyBranch).sort());
    expect(starts.map(branchOf)).toEqual(
      expect.arrayContaining([
        "decrease need absent",
        "decrease need present",
        "increase surplus absent",
      ]),
    );
  });

  it("c2 and c4 quote the claim text verbatim, the reason between (D1288)", () => {
    expectInOrder(answer("zh", cases.declineNeed.inputs), [
      "预计销售收入比基期减少 1,000,000.00，经营资产与经营负债按销售百分比同比例减少。",
      "经营负债减少得更多，净经营资产反而增加。",
      "融资总需求 400,000.00 全部需外部融资。",
    ]);
    expectInOrder(answer("en", cases.declineNeedOffset.inputs), [
      "Forecast sales fall by 1,000,000.00; operating assets and spontaneous liabilities fall in proportion.",
      "Spontaneous liabilities fall more, so net operating assets rise.",
      "Available financial assets (0.00) and the increase in retained earnings (270,000.00) meet part of the total financing need of 400,000.00; 130,000.00 must be raised externally.",
    ]);
    for (const text of everyAnswer(cases.declineNeed.inputs)) {
      expect(text).not.toContain("0.00 和留存收益增加 0.00");
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
  });
});
