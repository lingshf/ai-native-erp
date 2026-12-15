import {
  type AiInterpretContext,
  aiInterpretLimits,
  type EconomicValueAddedClaims,
  type EconomicValueAddedInput,
} from "@erp/core/application";
import { ma24Contrasts as cases, ma24EconomicValueAdded as ma24 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  combination,
  economicValueAddedContext,
  NEVER,
  reachable,
} from "./support/demo-answer-cases-economic-value-added.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/economic-value-added-claim-patterns.ts";

// FAMA-57 (D1213 ③) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, and says each claim value's whole branch sentence — and each
// combination sentence — only in that value's cases, with and without the principles (S63 rule
// 31). The Copilot instruction's side is in http/ai-interpret-ma-s67-economic-value-added.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: EconomicValueAddedInput, teaching = true) =>
  demoInterpretAnswer({
    ...economicValueAddedContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: EconomicValueAddedInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [["sample", ma24.inputs], ...Object.entries(cases).map(([n, c]) => [n, c.inputs])];
const claimCases = (named as [string, EconomicValueAddedInput][]).map(
  ([name, input]) => [name, input, economicValueAddedContext(input).result.claims] as const,
);

/**
 * Every figure as wide as the renderer can quote it (rule 35): each amount at 16 characters
 * ungrouped, wider than any reachable one (case j's EVA −159999999999.98, j2's NOPAT
 * 299999999999.97), and ROIC at its widest shown −9999.99 or null. The claims are set apart from
 * these figures: the bound is of the text.
 */
const widest = "-299999999999.97";
function boundOf(language: Language, teaching: boolean, claims: EconomicValueAddedClaims) {
  const input = { ...cases.widestNegative.inputs, netProfit: widest };
  const lengths = ["-9999.99", null].map((roic) => {
    const result = {
      adjustment: widest,
      nopat: widest,
      capital: widest,
      charge: widest,
      eva: widest,
      roic,
      claims,
    };
    const context = { scope: "economicValueAdded", language, teaching, input, result } as const;
    return demoInterpretAnswer(context satisfies AiInterpretContext).length;
  });
  return Math.max(...lengths);
}

/** D990 structural bound per language × teaching: the longest of the six combinations. */
function economicValueAddedStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...reachable.map((claims) => boundOf(language, teaching, claims)),
      );
  return bounds;
}

describe("demoEconomicValueAdded", () => {
  it("the sample: adjustment and NOPAT, capital and charge, EVA, profit, ROIC, principles", () => {
    const zh = answer("zh", ma24.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "税后调整额 4,500,000.00，税后净营业利润 12,500,000.00。",
      "调整后资本 90,000,000.00，资本成本 4,950,000.00。",
      "经济增加值为 7,550,000.00：税后净营业利润 12,500,000.00 超过资本成本 4,950,000.00，创造了价值。",
      "净利润 8,000,000.00 为正。",
      "投入资本回报率 13.89%，只作对照。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma24.inputs)).toContain(
      "Economic value added is 7,550,000.00: NOPAT 12,500,000.00 exceeds the capital charge 4,950,000.00, so value was created.",
    );
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    for (const text of everyAnswer(input)) {
      const { said, unsaid } = claimExpectations(claims);
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("d quotes the after-tax add-back; j2 says ROIC is beyond the display range", () => {
    expect(answer("zh", cases.valueWithoutProfit.inputs)).toContain(
      "研究开发费用调整项（税后 16,500,000.00）后",
    );
    for (const text of everyAnswer(cases.widestPositive.inputs))
      expect(text).toMatch(/超出显示范围|beyond the display range/u);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma24.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma24.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma24.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", ma24.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every combination at the widest figures fits", () => {
    for (const text of everyAnswer(cases.widestNegative.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = economicValueAddedStructuralBounds();
    console.info("MA-24 structural bounds", bounds);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all six claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "economicValueAdded");
    if (!entry?.claim) throw new Error("economicValueAdded is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => EconomicValueAddedClaims;
    const covered = new Set(startsOf(entry).map(({ inputs }) => combination(claim(inputs))));
    expect([...covered].sort()).toEqual(reachable.map(combination).sort());
  });
});
