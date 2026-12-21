import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateSustainableGrowth,
  type SustainableGrowthInput,
  sustainableGrowthClaimValues,
} from "@erp/core/application";
import {
  ma36Contrasts as cases,
  ma36SustainableGrowth as ma36,
  withMa36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { NEVER, sustainableGrowthContext } from "./support/demo-answer-cases-sustainable-growth.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations, methodPattern } from "./support/sustainable-growth-claim-patterns.ts";

// FAMA-80 (D1316) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama80.out.txt prints the sample, a and b;
// each claim value's sentence appears only in that value's cases, with and without the teaching
// paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s79-sustainable-growth.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: SustainableGrowthInput, teaching = true) =>
  demoInterpretAnswer({
    ...sustainableGrowthContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: SustainableGrowthInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma36.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, SustainableGrowthInput][];
const { gap: everyGap } = sustainableGrowthClaimValues;

function gapOf(input: SustainableGrowthInput) {
  const result = calculateSustainableGrowth(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims.gap;
}

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const facts = (gp: string) => ({
  zh: `销售净利率 10.00%，期末总资产周转次数 1.00，期末权益乘数 2.00，利润留存率 40.00%，计划增长率 ${gp}%。`,
  en: `Net profit margin 10.00%, asset turnover 1.00, equity multiplier 2.00 (closing balances), retention ratio 40.00%, planned growth ${gp}%.`,
});
const method = {
  zh: "权益净利率为 20.00%，可持续增长率 = 20.00% × 40.00% ÷（1 − 20.00% × 40.00%）= 8.70%。",
  en: "Return on equity is 20.00%, so the sustainable growth rate is 20.00% × 40.00% ÷ (1 − 20.00% × 40.00%) = 8.70%.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：可持续增长率是不增发新股、不回购股票，经营效率和财务政策不变时，销售所能达到的最大增长率。按期末权益计算，可持续增长率 = 权益净利率 × 利润留存率 ÷（1 − 权益净利率 × 利润留存率）。计划增长率超过它时，需要提高销售净利率、资产周转率、权益乘数或利润留存率，或者增发新股，否则资金不足。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: The sustainable growth rate is the highest sales growth a company can reach without issuing or buying back shares while its efficiency and financial policy stay unchanged. On closing balances it equals return on equity × retention ÷ (1 − return on equity × retention). Growth above it needs a higher margin, turnover, equity multiplier or retention, or new shares; otherwise funds run short. Nothing is posted.",
};

/** recompute-fama80.out.txt: the sample, a and b, with their lengths. */
const printed = [
  {
    name: "sample",
    input: ma36.inputs,
    gp: "12.00",
    lengths: [387, 901],
    claim: {
      zh: "计划增长率 12.00% 超过可持续增长率 8.70%；其他比率不变时，利润留存率需提高到 53.57%。",
      en: "Planned growth of 12.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged, retention must rise to 53.57%.",
    },
  },
  {
    name: "a",
    input: cases.within.inputs,
    gp: "8.00",
    lengths: [380, 915],
    claim: {
      zh: "计划增长率 8.00% 不超过可持续增长率 8.70%，不必增发新股或改变经营效率、财务政策。",
      en: "Planned growth of 8.00% does not exceed the 8.70% sustainable rate, so no new shares or change in efficiency or financial policy is needed.",
    },
  },
  {
    name: "b",
    input: cases.cannotClose.inputs,
    gp: "50.00",
    lengths: [420, 984],
    claim: {
      zh: "计划增长率 50.00% 超过可持续增长率 8.70%；其他比率不变时所需利润留存率 166.67% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。",
      en: "Planned growth of 50.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged it needs retention of 166.67%, above 100%, so the company must improve efficiency, raise leverage or issue shares.",
    },
  },
] as const;

/** Every placeholder as wide as the renderer can quote it (D1316 D990, recompute-fama80.py:147). */
function lengthOf(language: Language, teaching: boolean, gap: (typeof everyGap)[number]) {
  const hundred = "100.00";
  const input = {
    profitMargin: hundred,
    assetTurnover: hundred,
    equityMultiplier: hundred,
    retentionRatio: hundred,
    plannedGrowth: hundred,
  };
  const result = {
    returnOnEquity: "100000000.00",
    sustainableGrowth: "99999999999900.00",
    requiredRetention: "50000000.00",
    claims: { gap },
  };
  const context = { scope: "sustainableGrowth", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoSustainableGrowth", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(
      `${opening.zh}${facts(example.gp).zh}${method.zh}${example.claim.zh}${principles.zh}`,
    );
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(
      [opening.en, facts(example.gp).en, method.en, `${example.claim.en}${principles.en}`].join(
        " ",
      ),
    );
    expect(en).toHaveLength(enLength);
  });

  it("a′: the inputs are quoted normalised, 012 and 12.0 as 12.00, 2 as 2.00", () => {
    const quoted = facts("12.00").zh;
    expect(answer("zh", withMa36({ plannedGrowth: "012", equityMultiplier: "2" }))).toContain(
      quoted,
    );
    expect(answer("zh", withMa36({ plannedGrowth: "12.0", profitMargin: "10" }))).toContain(quoted);
  });

  it("w1 and w2 group the figures", () => {
    expect(answer("en", cases.w1.inputs)).toContain(
      "Return on equity is 12,987.01%, so the sustainable growth rate is 12,987.01% × ",
    );
    expect(answer("en", cases.w1.inputs)).toContain("= 99,999,999,999,900.00%.");
    expect(answer("zh", cases.w2.inputs)).toContain("所需利润留存率 50,000,000.00% 超过 100%");
  });

  it.each(named)("%s says only its own claim's sentence", (_, input) => {
    const { said, unsaid } = claimExpectations(sustainableGrowthContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      expect(text).toMatch(said);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(methodPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoSustainableGrowth teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma36.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma36.inputs, false)).toBe(
      `${opening.zh}${facts("12.00").zh}${method.zh}${printed[0].claim.zh}`,
    );
    expect(answer("en", cases.within.inputs, false)).not.toContain("principles: ");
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
        const lengths = everyGap.map((gap) => lengthOf(language, teaching, gap));
        bounds[key] = Math.max(...lengths);
        widest[key] = everyGap.filter((_, at) => lengths[at] === bounds[key]);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-36 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama80.py), each at retentionCannotClose; margin 138.
    expect(bounds).toEqual({ "zh+principles": 498, zh: 331, "en+principles": 1062, en: 616 });
    for (const values of Object.values(widest)) expect(values).toEqual(["retentionCannotClose"]);
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(138);
  });

  it("D990: the search's starts cover all 3 claim values", () => {
    const entry = searchEntries.find(({ scope }) => scope === "sustainableGrowth");
    if (!entry?.claim) throw new Error("sustainableGrowth is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as SustainableGrowthInput);
    expect([...new Set(starts.map(gapOf))].sort()).toEqual([...everyGap].sort());
  });
});
