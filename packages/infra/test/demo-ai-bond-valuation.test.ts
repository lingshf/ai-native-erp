import {
  type AiInterpretContext,
  aiInterpretLimits,
  type BondValuationInput,
} from "@erp/core/application";
import { ma30BondValuation as ma30, ma30Contrasts as cases, withMa30 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/bond-valuation.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations } from "./support/bond-valuation-claim-patterns.ts";
import { bondValuationContext, NEVER } from "./support/demo-answer-cases-bond-valuation.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-71 (D1285) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s75-bond-valuation.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: BondValuationInput, teaching = true) =>
  demoInterpretAnswer({
    ...bondValuationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: BondValuationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma30.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, BondValuationInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "债券价值等于未来各年利息和到期本金按折现率折成的现值之和。",
    "票面利率高于折现率时，债券价值高于面值（溢价）；两者相等时等于面值（平价）；票面利率较低时低于面值（折价）。",
    "债券价值高于市场价格时值得购买，低于市场价格时不值得购买。",
  ],
  en: [
    "A bond's value is the present value, at the discount rate, of its yearly interest and of the principal repaid at maturity.",
    "A coupon rate above the discount rate puts the value above face value (a premium); equal rates give par; a lower coupon rate gives a discount.",
    "The bond is worth buying when its value is above the market price, and not when it is below.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1285 D990): V, PVI and |D| at 31 × M
 * (17 characters), M, I, PVM and P at M (14), each rate at 100.00 and the term at 30, under each
 * of the nine branches.
 */
const M = "999999999.99";
const WIDE = "30999999999.69";
const widestInput = {
  faceValue: M,
  couponRate: "100.00",
  discountRate: "100.00",
  years: "30",
  price: M,
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [pricing, decision] = branch.split(" ") as [never, never];
  const result = {
    annualInterest: M,
    interestPresentValue: WIDE,
    principalPresentValue: M,
    bondValue: WIDE,
    valueLessPrice: `-${WIDE}`,
    claims: { pricing, decision },
  };
  const context = {
    scope: "bondValuation",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the nine branches, and the widest. */
function bondValuationStructuralBounds() {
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

describe("demoBondValuation", () => {
  it("the sample: facts, claims, interest and present values, then the teaching paragraph", () => {
    const zh = answer("zh", ma30.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "面值 1,000.00，票面利率 8.00%，每年付息一次，期限 5 年，折现率 10.00%，市场价格 920.00。",
        "债券价值 924.18 低于面值 1,000.00，按折价估值。",
        "债券价值比市场价格 920.00 高 4.18，按本页口径值得购买。",
        "每年利息 80.00，利息现值 303.26，本金现值 620.92。",
        "\n\n管理会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    expect(zh).toHaveLength(324);
    const en = answer("en", ma30.inputs);
    expectInOrder(en, [
      "Face value 1,000.00, coupon rate 8.00% paid once a year, term 5 years, discount rate 10.00%, market price 920.00.",
      "The bond's value of 924.18 is below its face value of 1,000.00, so it is valued at a discount.",
      "The value is 4.18 above the market price of 920.00, so on this page's basis the bond is worth buying.",
      "Annual interest 80.00; present value of interest 303.26; present value of principal 620.92.",
      "Management accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
    expect(en).toHaveLength(898);
  });

  it("a′: the term and rates are quoted normalised, 05 as 5 and 8 as 8.00", () => {
    const zh = answer("zh", withMa30({ years: "05", couponRate: "08" }));
    expect(zh).toContain("票面利率 8.00%，每年付息一次，期限 5 年，");
  });

  it("b quotes D unsigned: 15.75 below the price", () => {
    const zh = answer("zh", cases.premium.inputs);
    expect(zh).toContain("债券价值比市场价格 1,100.00 低 15.75，按本页口径不值得购买。");
    expect(zh).not.toContain("-15.75");
    expect(zh).not.toContain("\u221215.75");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = bondValuationContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma30.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma30.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma30.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.par.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = bondValuationStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-30 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama71.py).
    expect(bounds).toEqual({ "zh+principles": 409, zh: 278, "en+principles": 986, en: 573 });
    expect(widest).toEqual({ zh: "premium notWorth", en: "discount notWorth" });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 9 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "bondValuation");
    if (!entry?.claim) throw new Error("bondValuation is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as BondValuationInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
