import {
  type AiInterpretContext,
  aiInterpretLimits,
  type InvestmentPropertyClaims,
} from "@erp/core/application";
import {
  fa27Contrasts as cases,
  fa27InvestmentProperty as fa27,
  type InvestmentPropertySampleInputs,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  investmentPropertyContext,
  NEVER,
} from "./support/demo-answer-cases-investment-property.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimCases, claimExpectations } from "./support/investment-property-claim-patterns.ts";

// FAMA-54 (D1183 ③) AC 5–6: the demo answer quotes the context's own figures in both languages
// and says each claim value's sentence only in that value's cases; every counterexample is checked
// on the whole answer, both languages, with and without the principles (S63 rule 31). The Copilot
// instruction's side is in http/ai-interpret-fa-s65-investment-property.test.ts.
const answer = (language: "zh" | "en", input: InvestmentPropertySampleInputs, teaching = true) =>
  demoInterpretAnswer({
    ...investmentPropertyContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: InvestmentPropertySampleInputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/**
 * The widest text of each figure as the renderer quotes it, ungrouped (rule 35): a carrying amount
 * or depreciation is at most 999999999.99; a fair value change is at least -999999999.99; a
 * difference lies within -999999999.99 to 1499999999.98, so its bound takes the wider digits with
 * a sign. A year and a count take two digits.
 */
const widestUnsigned = "999999999.99";
const widestSigned = "-1499999999.98";
const widestTotals = {
  costDepreciation: widestUnsigned,
  fairValueChange: widestSigned,
  difference: widestSigned,
};
const widestEnd = { costCarrying: widestUnsigned, fairValue: widestUnsigned };

/** The five reachable combinations (D1183) and the unreachable `fvLower` + `none`, each first year and count at two digits. */
const reachable: InvestmentPropertyClaims[] = (["fvHigher", "fvLower", "equal"] as const).flatMap(
  (cumulative) =>
    (["none", "some"] as const).map((fvLoss) => ({
      cumulative,
      fvLoss,
      firstLossYear: fvLoss === "some" ? 10 : null,
      lossYears: fvLoss === "some" ? 10 : 0,
    })),
);

/** D990 structural bound per language × teaching: the longest combination at the widest figures. */
function structuralBounds(): Record<string, number> {
  const base = investmentPropertyContext(cases.widest.inputs);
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
              result: { years: 10, totals: widestTotals, end: widestEnd, claims },
            } as AiInterpretContext).length,
        ),
      );
  return bounds;
}

describe("demoInvestmentProperty", () => {
  it("case 1 (sample): basis, end, totals, cumulative, fall, in the task book's order", () => {
    const zh = answer("zh", fa27.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "公允价值模式不计提折旧",
      "第 3 年末，成本模式账面价值 8500000.00 元，公允价值模式账面价值 11200000.00 元。",
      "合计：成本模式折旧 1500000.00 元，公允价值变动 1200000.00 元，损益差额 2700000.00 元。",
      "比成本模式多 2700000.00，正好是公允价值 11200000.00 与成本模式账面价值 8500000.00 之差。",
      "第 2 年起有 1 年公允价值下降",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", fa27.inputs)).toContain(
      "End of year 3: carrying amount 8500000.00 (cost model), 11200000.00 (fair value model).",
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

  it("the teaching note follows ASBE 3 and forbids the change back, citing no IAS", () => {
    for (const text of everyAnswer(fa27.inputs).filter((_, at) => at % 2 === 0)) {
      expect(text).toMatch(/企业会计准则第3号|ASBE 3/u);
      expect(text).toMatch(/不得转为成本模式|may not change to the cost model/u);
      expect(text).not.toMatch(/IAS/u);
    }
  });

  it("D990 structural bound: every reachable combination at the widest figures fits", () => {
    for (const text of everyAnswer(cases.widest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    for (const length of Object.values(structuralBounds()))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover the reachable claim combinations of the cases", () => {
    const entry = searchEntries.find(({ scope }) => scope === "investmentProperty");
    if (!entry?.claim) throw new Error("investmentProperty is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => object;
    const combinations = new Set(
      startsOf(entry).map(({ inputs }) => Object.values(claim(inputs)).join("+")),
    );
    expect([...combinations].sort()).toEqual([
      "equal+none",
      "equal+some",
      "fvHigher+none",
      "fvHigher+some",
      "fvLower+some",
    ]);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa27.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa27.inputs, false)).not.toContain("会计原理");
    expect(answer("en", fa27.inputs, true)).toContain("Accounting principles: ");
  });
});
