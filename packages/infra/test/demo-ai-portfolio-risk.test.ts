import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculatePortfolioRisk,
  type PortfolioRiskInput,
  portfolioRiskClaimValues,
} from "@erp/core/application";
import { ma38Contrasts as cases, ma38PortfolioRisk as ma38, withMa38 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { NEVER, portfolioRiskContext } from "./support/demo-answer-cases-portfolio-risk.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations, methodPattern } from "./support/portfolio-risk-claim-patterns.ts";

// FAMA-83 (D1322) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama83.out.txt prints the sample, a and b;
// each claim value's sentence appears only in that value's cases, with and without the teaching
// paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s80-portfolio-risk.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: PortfolioRiskInput, teaching = true) =>
  demoInterpretAnswer({
    ...portfolioRiskContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: PortfolioRiskInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma38.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, PortfolioRiskInput][];
const { diversification: everyChoice } = portfolioRiskClaimValues;

function choiceOf(input: PortfolioRiskInput) {
  const result = calculatePortfolioRisk(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims.diversification;
}

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：组合的预期报酬率是两种证券预期报酬率按投资比例的加权平均。两种证券都有风险、各投一部分时，组合标准差只在相关系数为 1 时等于两种证券标准差的加权平均，相关系数小于 1 时低于加权平均。相关系数越小，组合标准差越低；相关系数为 −1 时组合标准差可以降到 0。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: The portfolio's expected return is the average of the two, weighted by the shares invested. When both securities are risky and both are held, its standard deviation equals the weighted average of the two only when the correlation is 1, and is lower when the correlation is below 1. The lower the correlation, the lower the portfolio standard deviation; at −1 it can fall to 0. Nothing is posted.",
};

/** recompute-fama83.out.txt: the sample, a and b, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: ma38.inputs,
    lengths: [545, 1106],
    zh: [
      "证券 A 预期报酬率 10.00%、标准差 12.00%，证券 B 预期报酬率 18.00%、标准差 20.00%，投资于 A 的比例 50.00%，相关系数 0.20。",
      "组合预期报酬率 = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%；组合标准差 = √（50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%）= 12.65%；加权平均标准差 = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%。",
      "组合标准差 12.65% 低于加权平均标准差 16.00%，但不低于两种证券中较低的标准差 12.00%，按本页口径组合分散了一部分风险。",
    ],
    en: [
      "A: expected return 10.00%, standard deviation 12.00%; B: expected return 18.00%, standard deviation 20.00%; share in A 50.00%, correlation 0.20.",
      "Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%) = 12.65%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%.",
      "The 12.65% portfolio standard deviation is below the 16.00% weighted average but not below 12.00%, the lower of the two, so on this page's basis it spreads part of the risk.",
    ],
  },
  {
    name: "a",
    input: cases.perfect.inputs,
    lengths: [522, 1063],
    zh: [
      "证券 A 预期报酬率 10.00%、标准差 12.00%，证券 B 预期报酬率 18.00%、标准差 20.00%，投资于 A 的比例 50.00%，相关系数 1.00。",
      "组合预期报酬率 = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%；组合标准差 = √（50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 1.00 × 12.00% × 20.00%）= 16.00%；加权平均标准差 = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%。",
      "组合标准差 16.00% 等于加权平均标准差 16.00%，按本页口径这一组合没有分散风险。",
    ],
    en: [
      "A: expected return 10.00%, standard deviation 12.00%; B: expected return 18.00%, standard deviation 20.00%; share in A 50.00%, correlation 1.00.",
      "Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 1.00 × 12.00% × 20.00%) = 16.00%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%.",
      "The 16.00% portfolio standard deviation equals the 16.00% weighted average, so on this page's basis the portfolio spreads no risk.",
    ],
  },
  {
    name: "b",
    input: cases.opposite.inputs,
    lengths: [533, 1090],
    zh: [
      "证券 A 预期报酬率 10.00%、标准差 12.00%，证券 B 预期报酬率 18.00%、标准差 20.00%，投资于 A 的比例 50.00%，相关系数 -1.00。",
      "组合预期报酬率 = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%；组合标准差 = √（50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × -1.00 × 12.00% × 20.00%）= 4.00%；加权平均标准差 = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%。",
      "组合标准差 4.00% 低于两种证券中较低的标准差 12.00%，按本页口径组合的波动比单独持有任一种证券都小。",
    ],
    en: [
      "A: expected return 10.00%, standard deviation 12.00%; B: expected return 18.00%, standard deviation 20.00%; share in A 50.00%, correlation -1.00.",
      "Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × -1.00 × 12.00% × 20.00%) = 4.00%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%.",
      "The 4.00% portfolio standard deviation is below 12.00%, the lower of the two securities', so on this page's basis it varies less than either security alone.",
    ],
  },
] as const;

/** Every placeholder as wide as the renderer can quote it (D1322 D990): 100.00 and ρ -1.00. */
function lengthOf(
  language: Language,
  teaching: boolean,
  diversification: (typeof everyChoice)[number],
) {
  const widest = "100.00";
  const input = {
    returnA: widest,
    stdDevA: widest,
    returnB: widest,
    stdDevB: widest,
    weightA: widest,
    correlation: "-1.00",
  };
  const result = {
    weightB: widest,
    portfolioReturn: widest,
    portfolioStdDev: widest,
    weightedStdDev: widest,
    claims: { diversification },
  };
  const context = { scope: "portfolioRisk", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoPortfolioRisk", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("a′: the inputs are quoted normalised, 0.2 as 0.20, 50 as 50.00, 010 as 10.00", () => {
    const [quoted] = printed[0].zh;
    expect(answer("zh", withMa38({ correlation: "0.2", weightA: "50" }))).toContain(quoted);
    expect(answer("zh", withMa38({ returnA: "010", correlation: "00.20" }))).toContain(quoted);
  });

  it('"-0" reads as zero: the same answer as c, never "-0.00"', () => {
    const negativeZero = withMa38({ correlation: "-0" });
    expect(everyAnswer(negativeZero)).toEqual(everyAnswer(cases.uncorrelated.inputs));
    expect(answer("en", negativeZero)).toContain("correlation 0.00.");
    expect(answer("en", negativeZero)).not.toContain("-0.00");
  });

  it("w1 and w2 quote the widest figures, w2 a negative correlation", () => {
    expect(answer("en", cases.w1.inputs)).toContain(
      "portfolio standard deviation = √(50.00%² × 100.00%² + 50.00%² × 100.00%² + 2 × 50.00% × 50.00% × 1.00 × 100.00% × 100.00%) = 100.00%",
    );
    expect(answer("zh", cases.w2.inputs)).toContain(
      "组合标准差 0.00% 低于两种证券中较低的标准差 100.00%",
    );
  });

  it.each(named)("%s says only its own claim's sentence", (_, input) => {
    const { said, unsaid } = claimExpectations(portfolioRiskContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      expect(text).toMatch(said);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(methodPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoPortfolioRisk teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma38.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma38.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.perfect.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every claim value at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, string[]> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = everyChoice.map((choice) => lengthOf(language, teaching, choice));
        bounds[key] = Math.max(...lengths);
        widest[key] = everyChoice.filter((_, at) => lengths[at] === bounds[key]);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-38 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama83.py): every cell widest at belowWeightedAverage;
    // margin 65.
    expect(bounds).toEqual({ "zh+principles": 574, zh: 425, "en+principles": 1135, en: 704 });
    expect(widest).toEqual({
      "zh+principles": ["belowWeightedAverage"],
      zh: ["belowWeightedAverage"],
      "en+principles": ["belowWeightedAverage"],
      en: ["belowWeightedAverage"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(65);
  });

  it("D990: the search's starts cover all 3 claim values", () => {
    const entry = searchEntries.find(({ scope }) => scope === "portfolioRisk");
    if (!entry?.claim) throw new Error("portfolioRisk is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as PortfolioRiskInput);
    expect([...new Set(starts.map(choiceOf))].sort()).toEqual([...everyChoice].sort());
  });
});
