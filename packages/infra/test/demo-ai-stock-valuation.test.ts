import {
  type AiInterpretContext,
  aiInterpretLimits,
  type StockValuationInput,
} from "@erp/core/application";
import { ma31Contrasts as cases, ma31StockValuation as ma31, withMa31 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/stock-valuation.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { NEVER, stockValuationContext } from "./support/demo-answer-cases-stock-valuation.ts";
import { claimExpectations } from "./support/stock-valuation-claim-patterns.ts";

// FAMA-72 (D1290) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s75-stock-valuation.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: StockValuationInput, teaching = true) =>
  demoInterpretAnswer({
    ...stockValuationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: StockValuationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma31.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, StockValuationInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "股票价值等于未来各年股利按必要报酬率折成的现值之和。",
    "股利每年按固定比率增长且增长率低于必要报酬率时，股票价值等于下一年股利除以两者之差；增长率为零时，等于每年股利除以必要报酬率。",
    "股票价值高于市场价格时值得购买，低于市场价格时不值得购买。",
  ],
  en: [
    "A share's value is the present value, at the required return, of all its future dividends.",
    "When dividends grow at a constant rate below the required return, the value is next year's dividend divided by the difference; with zero growth it is the yearly dividend divided by the required return.",
    "The share is worth buying when its value is above the market price, and not when it is below.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1290 D990): V and |D| at 15,000 × D0
 * (17 characters), D1 at 1.5 × D0 (12), D0 and P at their maxima, g at 50.00 and rs at 100.00,
 * under each of the six branches.
 */
const P = "999999999.99";
const WIDE = "14999999850.00";
const widestInput = {
  dividend: "999999.99",
  growthRate: "50.00",
  requiredReturn: "100.00",
  price: P,
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [growth, decision] = branch.split(" ") as [never, never];
  const result = {
    nextDividend: "1499999.99",
    shareValue: WIDE,
    valueLessPrice: `-${WIDE}`,
    claims: { growth, decision },
  };
  const context = {
    scope: "stockValuation",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the six branches, and the widest. */
function stockValuationStructuralBounds() {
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

describe("demoStockValuation", () => {
  it("the sample: facts, claims, next year's dividend, then the teaching paragraph", () => {
    const zh = answer("zh", ma31.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "最近一期每股股利 2.00，股利增长率 5.00%，必要报酬率 10.00%，市场价格 40.00。",
        "股利每年按 5.00% 固定增长，按固定增长模型，股票价值 42.00 等于下一年股利除以必要报酬率 10.00% 与增长率之差。",
        "股票价值比市场价格 40.00 高 2.00，按本页口径值得购买。",
        "预计下一年每股股利 2.10。",
        "\n\n管理会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    const en = answer("en", ma31.inputs);
    expectInOrder(en, [
      "Latest dividend per share 2.00, dividend growth rate 5.00%, required return 10.00%, market price 40.00.",
      "Dividends grow at 5.00% a year, so under the constant-growth model the share's value of 42.00 is next year's dividend divided by the required return of 10.00% less the growth rate.",
      "The value is 2.00 above the market price of 40.00, so on this page's basis the share is worth buying.",
      "Expected dividend per share next year 2.10.",
      "Management accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
  });

  it("a′: the rates and amounts are quoted normalised, 05 as 5.00 and 40 as 40.00", () => {
    const zh = answer("zh", withMa31({ growthRate: "05", price: "040" }));
    expect(zh).toContain("股利增长率 5.00%，必要报酬率 10.00%，市场价格 40.00。");
  });

  it("e quotes D unsigned: 10.00 below the price", () => {
    const zh = answer("zh", cases.higherReturn.inputs);
    expect(zh).toContain("股票价值比市场价格 40.00 低 10.00，按本页口径不值得购买。");
    expect(zh).not.toContain("-10.00");
    expect(zh).not.toContain("\u221210.00");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = stockValuationContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma31.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma31.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma31.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.zeroGrowth.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = stockValuationStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-31 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama72.py).
    expect(bounds).toEqual({ "zh+principles": 394, zh: 257, "en+principles": 1019, en: 578 });
    expect(widest).toEqual({ zh: "constant notWorth", en: "constant notWorth" });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 6 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "stockValuation");
    if (!entry?.claim) throw new Error("stockValuation is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as StockValuationInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
