import {
  type AiInterpretContext,
  aiInterpretLimits,
  type CostOfCapitalClaims,
  type CostOfCapitalInput,
} from "@erp/core/application";
import { ma23Contrasts as cases, ma23CostOfCapital as ma23 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations } from "./support/cost-of-capital-claim-patterns.ts";
import {
  combination,
  costOfCapitalContext,
  NEVER,
  reachable,
} from "./support/demo-answer-cases-cost-of-capital.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-56 (D1195 ③) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, and says each claim value's whole branch sentence only in that value's
// cases, with and without the principles (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s66-cost-of-capital.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: CostOfCapitalInput, teaching = true) =>
  demoInterpretAnswer({
    ...costOfCapitalContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: CostOfCapitalInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [["sample", ma23.inputs], ...Object.entries(cases).map(([n, c]) => [n, c.inputs])];
const claimCases = (named as [string, CostOfCapitalInput][]).map(
  ([name, input]) => [name, input, costOfCapitalContext(input).result.claims] as const,
);

/**
 * Every figure as wide as the renderer can quote it, ungrouped (rule 35): the DDM estimate and so
 * the WACCs and the gap at 11 characters (case j's 99999920.00); the CAPM at most 120.00; the
 * after-tax debt and the tax shield at most rd's 30.00; the two weights ten characters together,
 * as any reachable pair. The claims are set apart from these figures: the bound is of the text.
 */
const widest = "99999920.00";
function boundOf(language: Language, teaching: boolean, claims: CostOfCapitalClaims) {
  const input = { ...cases.widest.inputs, debtRate: "30.00", taxRate: "50.00" };
  const result = {
    afterTaxDebt: "30.00",
    equityCapm: "120.00",
    equityDdm: widest,
    debtWeight: "50.00",
    waccCapm: widest,
    waccDdm: widest,
    taxShield: "30.00",
    claims,
  };
  const context = { scope: "costOfCapital", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching: the longest of the nine combinations. */
function costOfCapitalStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...reachable.map((claims) => boundOf(language, teaching, claims)),
      );
  return bounds;
}

describe("demoCostOfCapital", () => {
  it("the sample: estimates, debt and weights, WACCs, debt claim, estimates claim, principles", () => {
    const zh = answer("zh", ma23.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "股权资本成本：CAPM 估计 10.20%，股利增长模型估计 11.00%。",
      "税后债务成本 4.50%，债务权重 40.00%，股权权重 60.00%。",
      "WACC：按 CAPM 7.92%，按股利增长模型 8.40%。",
      "按未舍入的债务权重计算，税盾效应为 0.60 个百分点。",
      "股利增长模型估计 11.00% 高于 CAPM 估计 10.20%，相差 0.80 个百分点",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma23.inputs)).toContain(
      "on the unrounded debt weight the tax shield is 0.60 percentage points.",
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

  it("a quotes no tax shield; e says 0.00; o says 0.59; r writes no weight product", () => {
    for (const text of everyAnswer(cases.noDebt.inputs))
      expect(text).not.toMatch(/税盾效应为|tax shield is/u);
    expect(answer("zh", cases.noTax.inputs)).toContain("税盾效应为 0.00 个百分点");
    const o = answer("zh", cases.shieldNotDifference.inputs);
    expect(o).toContain("税盾效应为 0.59 个百分点");
    expect(o).not.toMatch(/8\.50|低 0\.60/u);
    const r = answer("en", cases.exactWeight.inputs);
    expect(r).toContain("tax shield is 0.01 percentage points");
    expect(r).not.toContain("7.14% ×");
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma23.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma23.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma23.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", ma23.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every combination at the widest figures fits", () => {
    for (const text of everyAnswer(cases.widestDebt.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    for (const length of Object.values(costOfCapitalStructuralBounds()))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all nine claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "costOfCapital");
    if (!entry?.claim) throw new Error("costOfCapital is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => CostOfCapitalClaims;
    const covered = new Set(startsOf(entry).map(({ inputs }) => combination(claim(inputs))));
    expect([...covered].sort()).toEqual(reachable.map(combination).sort());
  });
});
