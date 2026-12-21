import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateOptionValuation,
  type OptionValuationInput,
  optionValuationClaimValues,
} from "@erp/core/application";
import { ma35Contrasts as cases, ma35OptionValuation as ma35, withMa35 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { NEVER, optionValuationContext } from "./support/demo-answer-cases-option-valuation.ts";
import { claimExpectations, detailPattern } from "./support/option-valuation-claim-patterns.ts";

// FAMA-78 (D1312) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s78-option-valuation.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: OptionValuationInput, teaching = true) =>
  demoInterpretAnswer({
    ...optionValuationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: OptionValuationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma35.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, OptionValuationInput][];

/** The four D990 branches (D1312): moneyness × timeValue, all reachable. */
const { moneyness: moneynesses, timeValue: timeValues } = optionValuationClaimValues;
const everyBranch = moneynesses.flatMap((moneyness) =>
  timeValues.map((time) => `${moneyness} ${time}`),
);
function branchOf(input: OptionValuationInput) {
  const result = calculateOptionValuation(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return `${result.claims.moneyness} ${result.claims.timeValue}`;
}

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "复制原理：买入 H 股股票并借入 B，组合到期价值与期权相同，期权价值 = H × 股价 − 借款，H = 期权价值差 ÷ 股价差。",
    "风险中性原理：上行概率 p =（无风险利率 + 下行幅度）÷（上行幅度 + 下行幅度），到期价值的期望值按无风险利率折现，与复制原理结果相同。",
    "看跌期权价值由平价关系得到：看跌 = 看涨 − 股价 + 执行价格现值；期权价值 = 内在价值 + 时间价值。",
  ],
  en: [
    "Replication: buy H shares and borrow B so the portfolio pays what the option pays; option value = H × price − borrowing, with H = payoff spread ÷ price spread.",
    "Risk neutrality: the up probability is p = (risk-free rate + down move) ÷ (up move + down move); discounting the expected payoff at the risk-free rate gives the same value.",
    "Put-call parity gives the put: put = call − stock price + PV of strike; option value = intrinsic value + time value.",
  ],
};

/**
 * Every placeholder as wide as the renderer can quote it (D1312 D990, recompute-fama78.py:161-163):
 * S0, K and every amount at 9,999,999.99, u at 1000.00, d at 99.99, r at 100.00, Su and Cu 14
 * characters, H and p at 1.0000 — under each of the four branches.
 */
const MAX = "9999999.99";
const widestInput = {
  stockPrice: MAX,
  upMove: "1000.00",
  downMove: "99.99",
  strikePrice: MAX,
  riskFreeRate: "100.00",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [moneyness, timeValue] = branch.split(" ") as [never, never];
  const result = {
    upPrice: "109999999.89",
    downPrice: MAX,
    upPayoff: "109999999.88",
    downPayoff: MAX,
    hedgeRatio: "1.0000",
    borrowing: MAX,
    callValue: MAX,
    upProbability: "1.0000",
    putValue: MAX,
    intrinsicValue: MAX,
    timeValue: MAX,
    claims: { moneyness, timeValue },
  };
  const context = {
    scope: "optionValuation",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches, and the widest. */
function optionValuationStructuralBounds() {
  const bounds: Record<string, number> = {};
  const widest: Record<string, string[]> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false]) {
      const key = `${language}${teachingOn ? "+principles" : ""}`;
      const lengths = everyBranch.map((branch) => lengthOf(language, teachingOn, branch));
      bounds[key] = Math.max(...lengths);
      widest[key] = everyBranch.filter((_, at) => lengths[at] === bounds[key]);
    }
  return { bounds, widest };
}

describe("demoOptionValuation", () => {
  it("the sample: facts, claims and the detail sentence, then the teaching paragraph", () => {
    const zh = answer("zh", ma35.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "股票现价 60.00，一期后上行 25.00% 或下行 20.00%，执行价格 62.00，一期无风险利率 3.00%。",
        "现价 60.00 不高于执行价格 62.00，看涨期权不处于实值，内在价值 0.00。",
        "看涨期权价值 6.45 高于内在价值，时间价值 6.45。",
        "上行股价 75.00、下行股价 48.00，到期价值 13.00 / 0.00；套期保值比率 0.4815，借款 22.44；风险中性上行概率 0.5111；看跌期权价值 6.65。",
        "\n\n管理会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    expect(zh).toHaveLength(466);
    const en = answer("en", ma35.inputs);
    expect(en).toBe(
      [
        "Demo interpretation: a template with these numbers filled in, not a real analysis.",
        "Stock price 60.00; over one period it rises 25.00% or falls 20.00%; strike 62.00; one-period risk-free rate 3.00%.",
        "The stock price 60.00 is not above the strike 62.00, so the call is not in the money; intrinsic value is 0.00.",
        "The call is worth 6.45, above its intrinsic value; time value is 6.45.",
        "Up price 75.00, down price 48.00; call payoffs 13.00 / 0.00; hedge ratio 0.4815, borrowing 22.44; risk-neutral up probability 0.5111; put value 6.65.\n\nManagement accounting principles:",
        ...teaching.en,
        "Nothing is posted.",
      ].join(" "),
    );
    expect(en).toHaveLength(1033);
  });

  it("a′: the inputs are quoted normalised, 03 and 3.0 as 3.00, 60 as 60.00", () => {
    const facts =
      "股票现价 60.00，一期后上行 25.00% 或下行 20.00%，执行价格 62.00，一期无风险利率 3.00%。";
    expect(answer("zh", withMa35({ stockPrice: "60", riskFreeRate: "03" }))).toContain(facts);
    expect(answer("zh", withMa35({ upMove: "25", riskFreeRate: "3.0" }))).toContain(facts);
  });

  it("w1 and w2 group the amounts, never the moves or the ratios", () => {
    const w1 = answer("en", cases.w1.inputs);
    expect(w1).toContain(
      "Stock price 9,999,999.99; over one period it rises 1000.00% or falls 99.99%; strike 0.01;",
    );
    expect(w1).toContain("Up price 109,999,999.89, down price 1,000.00;");
    expect(w1).toContain("hedge ratio 1.0000, borrowing 0.01; risk-neutral up probability 0.0909;");
    expect(answer("zh", cases.w2.inputs)).toContain(
      "看涨期权价值 9,090,537.15 高于内在价值，时间价值 9,090,537.15。",
    );
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = optionValuationContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(detailPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoOptionValuation teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma35.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma35.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma35.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.inTheMoney.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = optionValuationStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-35 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama78.py).
    expect(bounds).toEqual({ "zh+principles": 570, zh: 359, "en+principles": 1141, en: 637 });
    expect(widest).toEqual({
      "zh+principles": ["notInTheMoney hasTimeValue"],
      zh: ["notInTheMoney hasTimeValue"],
      "en+principles": ["notInTheMoney noTimeValue"],
      en: ["notInTheMoney noTimeValue"],
    });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 4 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "optionValuation");
    if (!entry?.claim) throw new Error("optionValuation is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as OptionValuationInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
