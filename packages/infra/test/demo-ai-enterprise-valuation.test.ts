import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateEnterpriseValuation,
  type EnterpriseValuationInput,
  enterpriseValuationClaimValues,
} from "@erp/core/application";
import {
  ma32Contrasts as cases,
  ma32EnterpriseValuation as ma32,
  withMa32,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import {
  enterpriseValuationContext,
  NEVER,
} from "./support/demo-answer-cases-enterprise-valuation.ts";
import { claimExpectations } from "./support/enterprise-valuation-claim-patterns.ts";

// FAMA-73 (D1299) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s76-enterprise-valuation.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: EnterpriseValuationInput, teaching = true) =>
  demoInterpretAnswer({
    ...enterpriseValuationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: EnterpriseValuationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma32.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, EnterpriseValuationInput][];

/** The four D990 branches (D1299 ⑤): terminal × equity, all reachable. */
const { terminal: terminals, equity: equities } = enterpriseValuationClaimValues;
const everyBranch = terminals.flatMap((terminal) => equities.map((e) => `${terminal} ${e}`));
function branchOf(input: EnterpriseValuationInput) {
  const result = calculateEnterpriseValuation(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return `${result.claims.terminal} ${result.claims.equity}`;
}

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "企业实体价值等于预测期各年实体现金流量和预测期末终值按加权平均资本成本折成的现值之和。",
    "预测期以后现金流量按固定比率永续增长且增长率低于资本成本时，终值等于第 3 年现金流量乘以一加增长率，再除以资本成本与增长率之差。",
    "股权价值等于企业实体价值减去净债务。",
  ],
  en: [
    "Entity value is the present value, at the weighted average cost of capital, of each forecast year's free cash flow plus the terminal value.",
    "When later cash flows grow at a constant rate below the cost of capital, the terminal value is the third year's cash flow times one plus the growth rate, divided by the cost of capital less the growth rate.",
    "Equity value is the entity value less net debt.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1299 D990, recompute-fama73.py `widest`):
 * F1, F2, PV1 and PV2 at −999,999.99, F3 and PV3 at 999,999.99, PVF at −1,999,999.98, TV and PVTV
 * at 15,000 × F3, E at 15,002,999,849.97, Q at −1,001,999,999.97 (17 characters), ND at
 * −999,999,999.99, w at 100.00 and g at 50.00, under each of the four branches.
 */
const F_MIN = "-999999.99";
const F_MAX = "999999.99";
const TV_MAX = "14999999850.00";
const widestInput = {
  fcf1: F_MIN,
  fcf2: F_MIN,
  fcf3: F_MAX,
  wacc: "100.00",
  growthRate: "50.00",
  netDebt: "-999999999.99",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [terminal, equity] = branch.split(" ") as [never, never];
  const result = {
    presentValue1: F_MIN,
    presentValue2: F_MIN,
    presentValue3: F_MAX,
    forecastPresentValue: "-1999999.98",
    terminalValue: TV_MAX,
    terminalPresentValue: TV_MAX,
    entityValue: "15002999849.97",
    equityValue: "-1001999999.97",
    claims: { terminal, equity },
  };
  const context = {
    scope: "enterpriseValuation",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches, and the widest. */
function enterpriseValuationStructuralBounds() {
  const bounds: Record<string, number> = {};
  const widest: Record<string, string> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false]) {
      const key = `${language}${teachingOn ? "+principles" : ""}`;
      const lengths = everyBranch.map((branch) => lengthOf(language, teachingOn, branch));
      bounds[key] = Math.max(...lengths);
      widest[language] = everyBranch[lengths.indexOf(bounds[key])] ?? "";
    }
  return { bounds, widest };
}

describe("demoEnterpriseValuation", () => {
  it("the sample: facts, claims, present values and terminal value, then the teaching paragraph", () => {
    const zh = answer("zh", ma32.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "第 1 至 3 年实体现金流量 600.00、700.00、800.00，加权平均资本成本 10.00%，永续增长率 5.00%，净债务 3,000.00。",
        "终值现值 12,622.09 高于预测期现金流量现值合计 1,725.01，企业价值主要来自预测期以后。",
        "企业实体价值 14,347.10 减去净债务 3,000.00，股权价值为 11,347.10。",
        "各年现值 545.45、578.51、601.05，终值 16,800.00。",
        "\n\n管理会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    expect(zh).toHaveLength(394);
    const en = answer("en", ma32.inputs);
    expectInOrder(en, [
      "Free cash flow for years 1 to 3 600.00, 700.00 and 800.00, weighted average cost of capital 10.00%, perpetual growth rate 5.00%, net debt 3,000.00.",
      "The terminal value's present value of 12,622.09 is above the 1,725.01 total present value of the forecast years, so most of the value comes after them.",
      "The entity value of 14,347.10 less net debt of 3,000.00 gives an equity value of 11,347.10.",
      "Present values by year 545.45, 578.51 and 601.05; terminal value 16,800.00.",
      "Management accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
    expect(en).toHaveLength(999);
  });

  it("a′: the inputs are quoted normalised, 010 as 10.00 and 600 as 600.00", () => {
    const zh = answer("zh", withMa32({ fcf1: "600", wacc: "010", netDebt: "3000" }));
    expect(zh).toContain(
      "第 1 至 3 年实体现金流量 600.00、700.00、800.00，加权平均资本成本 10.00%，永续增长率 5.00%，净债务 3,000.00。",
    );
  });

  it("a and e quote negative amounts signed, as the page shows them", () => {
    const a = answer("zh", cases.highWacc.inputs);
    expect(a).toContain(
      "企业实体价值 2,453.65 减去净债务 3,000.00，股权价值为 \u2212546.35，不大于零",
    );
    const e = answer("en", cases.negativeYear.inputs);
    expect(e).toContain("Free cash flow for years 1 to 3 \u2212500.00, 200.00 and 800.00,");
    expect(e).toContain("Present values by year \u2212454.55, 165.29 and 601.05;");
    const c = answer("zh", cases.netAssets.inputs);
    expect(c).toContain("减去净债务 \u2212500.00，股权价值为 2,953.65。");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = enterpriseValuationContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoEnterpriseValuation teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma32.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma32.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma32.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.highWacc.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = enterpriseValuationStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-32 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama73.py).
    expect(bounds).toEqual({ "zh+principles": 495, zh: 350, "en+principles": 1156, en: 707 });
    expect(widest).toEqual({ zh: "notDominant nonPositive", en: "notDominant nonPositive" });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 4 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "enterpriseValuation");
    if (!entry?.claim) throw new Error("enterpriseValuation is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as EnterpriseValuationInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
