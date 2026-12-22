import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateShortTermFinancing,
  type ShortTermFinancingInput,
  shortTermFinancingClaimValues,
} from "@erp/core/application";
import {
  ma37Contrasts as cases,
  ma37ShortTermFinancing as ma37,
  withMa37,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  NEVER,
  shortTermFinancingContext,
} from "./support/demo-answer-cases-short-term-financing.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations, methodPattern } from "./support/short-term-financing-claim-patterns.ts";

// FAMA-81 (D1319) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama81.out.txt prints the sample, a and b;
// each claim value's sentence appears only in that value's cases, with and without the teaching
// paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s79-short-term-financing.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: ShortTermFinancingInput, teaching = true) =>
  demoInterpretAnswer({
    ...shortTermFinancingContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: ShortTermFinancingInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma37.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, ShortTermFinancingInput][];
const { financing: everyChoice } = shortTermFinancingClaimValues;

function choiceOf(input: ShortTermFinancingInput) {
  const result = calculateShortTermFinancing(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims.financing;
}

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：放弃现金折扣，等于为多占用（信用期 − 折扣期）天的货款付出折扣金额的代价，折成年利率就是放弃折扣的成本。银行要求补偿性余额时，企业只能动用借款的（1 − 补偿性余额比例），实际利率 = 名义利率 ÷（1 − 补偿性余额比例）。放弃折扣的成本高于借款实际利率时，借款享受折扣；低于时放弃折扣，在信用期末付款。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: Forgoing a cash discount means paying the discount to keep the money for the extra days between the discount and credit periods; as a yearly rate this is the cost of forgoing it. When the bank requires a compensating balance, the company can use only (1 − that ratio) of the loan, so the effective rate is the nominal rate ÷ (1 − the ratio). If forgoing costs more than the effective loan rate, borrow and take the discount; if less, forgo it and pay at the end of the credit period. Nothing is posted.",
};

/** recompute-fama81.out.txt: the sample, a and b, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: ma37.inputs,
    lengths: [422, 1053],
    zh: [
      "现金折扣率 2.00%，折扣期 10 天，信用期 30 天，短期借款名义年利率 12.00%，补偿性余额比例 20.00%。",
      "放弃现金折扣的成本 = 2.00% ÷（1 − 2.00%）× 360 ÷（30 − 10）= 36.73%；短期借款实际利率 = 12.00% ÷（1 − 20.00%）= 15.00%。",
      "放弃现金折扣的成本 36.73% 高于短期借款实际利率 15.00%，按本页口径应借入短期借款，在折扣期内付款享受折扣。",
    ],
    en: [
      "Cash discount 2.00%, discount period 10 days, credit period 30 days, nominal loan rate 12.00% a year, compensating balance 20.00%.",
      "Cost of forgoing the discount = 2.00% ÷ (1 − 2.00%) × 360 ÷ (30 − 10) = 36.73%; effective loan rate = 12.00% ÷ (1 − 20.00%) = 15.00%.",
      "The 36.73% cost of forgoing the discount is above the 15.00% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.",
    ],
  },
  {
    name: "a",
    input: cases.forgo.inputs,
    lengths: [414, 1068],
    zh: [
      "现金折扣率 1.00%，折扣期 10 天，信用期 60 天，短期借款名义年利率 12.00%，补偿性余额比例 20.00%。",
      "放弃现金折扣的成本 = 1.00% ÷（1 − 1.00%）× 360 ÷（60 − 10）= 7.27%；短期借款实际利率 = 12.00% ÷（1 − 20.00%）= 15.00%。",
      "放弃现金折扣的成本 7.27% 低于短期借款实际利率 15.00%，按本页口径应放弃折扣，在信用期末付款。",
    ],
    en: [
      "Cash discount 1.00%, discount period 10 days, credit period 60 days, nominal loan rate 12.00% a year, compensating balance 20.00%.",
      "Cost of forgoing the discount = 1.00% ÷ (1 − 1.00%) × 360 ÷ (60 − 10) = 7.27%; effective loan rate = 12.00% ÷ (1 − 20.00%) = 15.00%.",
      "The 7.27% cost of forgoing the discount is below the 15.00% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period.",
    ],
  },
  {
    name: "b",
    input: cases.equal.inputs,
    lengths: [407, 1013],
    zh: [
      "现金折扣率 1.00%，折扣期 10 天，信用期 30 天，短期借款名义年利率 10.00%，补偿性余额比例 45.00%。",
      "放弃现金折扣的成本 = 1.00% ÷（1 − 1.00%）× 360 ÷（30 − 10）= 18.18%；短期借款实际利率 = 10.00% ÷（1 − 45.00%）= 18.18%。",
      "放弃现金折扣的成本与短期借款实际利率相等，都是 18.18%，按本页口径两种做法成本相同。",
    ],
    en: [
      "Cash discount 1.00%, discount period 10 days, credit period 30 days, nominal loan rate 10.00% a year, compensating balance 45.00%.",
      "Cost of forgoing the discount = 1.00% ÷ (1 − 1.00%) × 360 ÷ (30 − 10) = 18.18%; effective loan rate = 10.00% ÷ (1 − 45.00%) = 18.18%.",
      "The cost of forgoing the discount equals the effective loan rate at 18.18%, so on this page's basis both choices cost the same.",
    ],
  },
] as const;

/** Every placeholder as wide as the renderer can quote it (D1319 D990, recompute-fama81.py:140). */
function lengthOf(language: Language, teaching: boolean, financing: (typeof everyChoice)[number]) {
  const input = {
    discountRate: "99.99",
    discountDays: "364",
    creditDays: "365",
    loanRate: "100.00",
    compensatingBalance: "99.99",
  };
  const result = {
    forgoCost: "359964000.00",
    usableShare: "0.01",
    effectiveLoanRate: "1000000.00",
    claims: { financing },
  };
  const context = { scope: "shortTermFinancing", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoShortTermFinancing", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("a′: the inputs are quoted normalised, 012 as 12.00, 2 as 2.00, 010 days as 10", () => {
    const [quoted] = printed[0].zh;
    expect(answer("zh", withMa37({ loanRate: "012", discountRate: "2" }))).toContain(quoted);
    expect(answer("zh", withMa37({ discountDays: "010", compensatingBalance: "20.0" }))).toContain(
      quoted,
    );
  });

  it("w1 and w2 group the figures", () => {
    expect(answer("en", cases.w1.inputs)).toContain("= 359,964,000.00%; effective loan rate");
    expect(answer("zh", cases.w2.inputs)).toContain("短期借款实际利率 1,000,000.00%");
  });

  it.each(named)("%s says only its own claim's sentence", (_, input) => {
    const { said, unsaid } = claimExpectations(shortTermFinancingContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      expect(text).toMatch(said);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(methodPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoShortTermFinancing teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma37.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma37.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.forgo.inputs, false)).not.toContain("principles: ");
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
    console.info("MA-37 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama81.py): zh at borrowToTakeDiscount, en at
    // forgoDiscount; margin 89.
    expect(bounds).toEqual({ "zh+principles": 463, zh: 290, "en+principles": 1111, en: 573 });
    expect(widest).toEqual({
      "zh+principles": ["borrowToTakeDiscount"],
      zh: ["borrowToTakeDiscount"],
      "en+principles": ["forgoDiscount"],
      en: ["forgoDiscount"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(89);
  });

  it("D990: the search's starts cover all 3 claim values", () => {
    const entry = searchEntries.find(({ scope }) => scope === "shortTermFinancing");
    if (!entry?.claim) throw new Error("shortTermFinancing is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ShortTermFinancingInput);
    expect([...new Set(starts.map(choiceOf))].sort()).toEqual([...everyChoice].sort());
  });
});
