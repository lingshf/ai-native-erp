import {
  type AiInterpretContext,
  aiInterpretLimits,
  type FxStatementTranslationInput,
  fxStatementTranslationClaimValues,
} from "@erp/core/application";
import {
  fa32Contrasts as cases,
  fa32FxStatementTranslation as fa32,
  withFa32,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/fx-statement-translation.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  fxStatementTranslationContext,
  NEVER,
} from "./support/demo-answer-cases-fx-statement-translation.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/fx-statement-translation-claim-patterns.ts";

// FAMA-63 (D1251) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, each amount once; each claim value's sentence appears only in that
// value's cases, with and without the principles (S63 rule 31). The Copilot instruction's side
// is in http/ai-interpret-fa-s70-fx-statement-translation.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: FxStatementTranslationInput, teaching = true) =>
  demoInterpretAnswer({
    ...fxStatementTranslationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: FxStatementTranslationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa32.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, FxStatementTranslationInput][];

/**
 * Every figure as wide as the renderer can quote it (rule 35): the typed amounts at
 * 999,999,999.99 (signed where they may be), the rates at 99.9999, A′, L′ and K′ at
 * 99,999,899,999.00, NP′ at −99,999,899,999.00, RE′ at −100,999,899,998.99, OCI′ at
 * −300,999,699,996.99 and Δ at −301,999,699,996.98, under each of the nine branches.
 */
const wide = "999999999.99";
const translated = "99999899999.00";
const typedProfit = { profit: wide, loss: `-${wide}`, zero: "0" } as const;

function lengthOf(language: Language, teaching: boolean, branch: string) {
  const [differenceSign, profit] = branch.split(" ") as [
    (typeof fxStatementTranslationClaimValues.differenceSign)[number],
    keyof typeof typedProfit,
  ];
  const input = {
    ...withFa32({ totalAssets: wide, totalLiabilities: wide, paidInCapital: wide }),
    netProfit: typedProfit[profit],
    openingRetainedEarnings: `-${wide}`,
    openingTranslationDifference: `-${wide}`,
    closingRate: "99.9999",
    capitalRate: "99.9999",
    averageRate: "99.9999",
  };
  const result = {
    assets: translated,
    liabilities: translated,
    paidInCapital: translated,
    netProfit: `-${translated}`,
    closingRetainedEarnings: "-100999899998.99",
    closingTranslationDifference: "-300999699996.99",
    translationDifference: "-301999699996.98",
    claims: { differenceSign },
  };
  const context = { scope: "fxStatementTranslation", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the nine branches. */
function fxStatementTranslationStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teaching, branch)),
      );
  return bounds;
}

describe("demoFxStatementTranslation", () => {
  it("the sample: the facts, the translated lines, the claim and closing balance, principles", () => {
    const zh = answer("zh", fa32.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "境外子公司资产 2,000,000.00、负债 800,000.00、实收资本 1,000,000.00，本年净利润 150,000.00（外币）；期初未分配利润 345,000.00 元，期初外币报表折算差额 152,500.00 元；期末汇率 7.1000，实收资本的历史汇率 6.8000，平均汇率 7.0500。",
      "资产、负债按期末汇率折算为 14,200,000.00 元与 5,680,000.00 元；实收资本按历史汇率折算为 6,800,000.00 元；净利润按平均汇率折算为 1,057,500.00 元，期末未分配利润 1,402,500.00 元。",
      "本年外币报表折算差额 165,000.00，贷记其他综合收益。",
      "期末其他综合收益（外币报表折算差额）317,500.00，资产负债表平衡。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", fa32.inputs)).toContain(
      "This year's translation difference is 165,000.00, credited to other comprehensive income.",
    );
  });

  it("c says the net loss unsigned; z0 says the net profit is 0 and no difference", () => {
    expect(answer("zh", cases.netLoss.inputs)).toMatch(/本年净亏损 [\d,.]+（外币）/u);
    expect(answer("en", cases.netLoss.inputs)).toMatch(/ and net loss [\d,.]+ \(foreign/u);
    const z0 = answer("zh", cases.noProfitNone.inputs);
    expect(z0).toContain("，本年净利润为 0（外币）");
    expect(z0).toContain("本年外币报表折算差额为 0。");
  });

  it.each(named)("%s says only its own claim's sentence", (_, input) => {
    const { said, unsaid } = claimExpectations(fxStatementTranslationContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa32.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa32.inputs, false)).not.toContain("会计原理");
    expect(answer("en", cases.netLoss.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", cases.netLoss.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    const widest = [cases.widestGain, cases.widestLoss, cases.smallestRates, cases.widestRetained];
    for (const { inputs } of widest)
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = fxStatementTranslationStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-32 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 9 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "fxStatementTranslation");
    if (!entry?.claim) throw new Error("fxStatementTranslation is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as FxStatementTranslationInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
