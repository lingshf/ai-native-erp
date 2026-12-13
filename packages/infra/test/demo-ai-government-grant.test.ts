import {
  type AiInterpretContext,
  aiInterpretLimits,
  type GovernmentGrantClaims,
} from "@erp/core/application";
import {
  fa26Contrasts as cases,
  fa26GovernmentGrant as fa26,
  type GovernmentGrantSampleInputs,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { governmentGrantContext, NEVER } from "./support/demo-answer-cases-government-grant.ts";
import { claimCases, claimExpectations } from "./support/government-grant-claim-patterns.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-52 (D1173 ③) AC 5–6: the demo answer quotes the context's own figures in both languages and
// says each claim value's sentence only in that value's cases; every counterexample is checked on
// the whole answer, both languages, with and without the principles (S63 rule 31). The Copilot
// instruction's side is in http/ai-interpret-fa-s64-government-grant.test.ts.
const answer = (language: "zh" | "en", input: GovernmentGrantSampleInputs, teaching = true) =>
  demoInterpretAnswer({
    ...governmentGrantContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: GovernmentGrantSampleInputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/**
 * The widest text of each figure: an amount is quoted ungrouped, at most 12 characters
 * (999999999.99); the bound uses 14, as if grouped, and two digits for a year and a count.
 */
const widestAmount = "99999999999.99";
const widestColumns = {
  grossDepreciation: widestAmount,
  release: widestAmount,
  grossNet: widestAmount,
  netDepreciation: widestAmount,
};

/** The four reachable combinations (D1173), each first year and count at two digits. */
const reachable: GovernmentGrantClaims[] = [
  ["sameEveryYear", "partial", "none"],
  ["sameEveryYear", "full", "none"],
  ["roundingOnly", "partial", "none"],
  ["roundingOnly", "partial", "rounding"],
].map(([effect, coverage, grossNegative]) => {
  const differs = effect === "roundingOnly";
  const negative = grossNegative === "rounding";
  return {
    effect,
    coverage,
    firstDifferentYear: differs ? 50 : null,
    differentYears: differs ? 50 : 0,
    grossNegative,
    firstNegativeYear: negative ? 50 : null,
    negativeYears: negative ? 50 : 0,
  } as GovernmentGrantClaims;
});

/** D990 structural bound per language × teaching: the longest combination at the widest figures. */
function structuralBounds(): Record<string, number> {
  const base = governmentGrantContext({
    cost: "999999999.99",
    residual: "999999999.98",
    life: "50",
    grant: "0.01",
  });
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...reachable.map(
          (claims) =>
            demoInterpretAnswer({
              ...base,
              language,
              teaching,
              result: { firstYear: widestColumns, totals: widestColumns, years: 50, claims },
            } as AiInterpretContext).length,
        ),
      );
  return bounds;
}

describe("demoGovernmentGrant", () => {
  it("case 1 (sample): basis, year 1, totals, effect, coverage, in the task book's order", () => {
    const zh = answer("zh", fa26.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "补助作为递延收益在 10 年内同进度摊销",
      "第 1 年总额法折旧 120000.00 元，递延收益摊销 60000.00 元，净影响 60000.00 元；净额法折旧 60000.00 元。",
      "合计：总额法折旧 1200000.00 元，摊销 600000.00 元，净影响 600000.00 元；净额法折旧 600000.00 元。",
      "两种方法每年计入损益的金额相同，只是列报不同",
      "净额法按扣除补助后的 600000.00 计提折旧。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", fa26.inputs)).toContain(
      "Year 1: gross depreciation 120000.00, release 60000.00, net effect 60000.00; net-method depreciation 60000.00.",
    );
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("12: the negative sentence comes after the effect and before the coverage", () => {
    const zh = answer("zh", cases.tiny.inputs, false);
    const at = [
      "第 1 年起有 3 年相差",
      "总额法第 2 年起有 1 年摊销比折旧多 0.01 元",
      "净额法按扣除",
    ];
    const order = at.map((part) => zh.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("3: full coverage quotes the residual value to the cent", () => {
    expect(answer("zh", cases.full.inputs)).toContain("资产只剩残值 200000.00。");
    expect(answer("en", { ...cases.full.inputs, residual: "200000" })).toContain(
      "residual value of 200000.00.",
    );
  });

  it("D990 structural bound: every reachable combination at the widest figures fits", () => {
    for (const text of everyAnswer(cases.widest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    for (const length of Object.values(structuralBounds()))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover the four reachable claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "governmentGrant");
    if (!entry?.claim) throw new Error("governmentGrant is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => object;
    const combinations = new Set(
      startsOf(entry).map(({ inputs }) => Object.values(claim(inputs)).join("+")),
    );
    expect([...combinations].sort()).toEqual([
      "roundingOnly+partial+none",
      "roundingOnly+partial+rounding",
      "sameEveryYear+full+none",
      "sameEveryYear+partial+none",
    ]);
  });
  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa26.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa26.inputs, false)).not.toContain("会计原理");
    expect(answer("en", fa26.inputs, true)).toContain("Accounting principles: ");
  });
});
