import {
  type AiInterpretContext,
  aiInterpretLimits,
  type HeldForSaleInput,
} from "@erp/core/application";
import { fa33Contrasts as cases, fa33HeldForSale as fa33 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/held-for-sale.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { heldForSaleContext, NEVER } from "./support/demo-answer-cases-held-for-sale.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/held-for-sale-claim-patterns.ts";

// FAMA-64 (D1256) AC 6–7: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the principles (S63 rule 31), and the principle's three sentences follow in order.
// The Copilot instruction's side is in http/ai-interpret-fa-s71-held-for-sale.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: HeldForSaleInput, teaching = true) =>
  demoInterpretAnswer({
    ...heldForSaleContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: HeldForSaleInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa33.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, HeldForSaleInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's principle table (中英教学段对照), sentence by sentence. */
const principle = {
  zh: [
    "划分为持有待售时，按账面价值与公允价值减去出售费用后的净额孰低计量。",
    "持有待售期间不计提折旧。",
    "资产负债表日净额增加的，在划分后确认的减值金额内转回；划分前确认的减值不转回。",
  ],
  en: [
    "At classification, the asset is measured at the lower of its carrying amount and fair value less costs to sell.",
    "It is not depreciated while held for sale.",
    "A later increase is reversed only up to the impairment recognised since classification; impairment recognised before classification is not reversed.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1256 宽度): each typed amount and each
 * shown figure at M = 999,999,999.99 (14 characters; nothing shown is negative), under each of
 * the seven branches.
 */
const M = "999999999.99";
const widestInput = {
  cost: M,
  accumulatedDepreciation: M,
  priorImpairment: M,
  classificationFairValue: M,
  classificationCostsToSell: M,
  closingFairValue: M,
  closingCostsToSell: M,
};
function lengthOf(language: Language, teaching: boolean, branch: string) {
  const [classification, remeasurement] = branch.split(" ") as [never, never];
  const result = {
    bookValue: M,
    classificationNet: M,
    classificationImpairment: M,
    carryingAmountAfterClassification: M,
    closingNet: M,
    closingImpairment: M,
    reversal: M,
    unrecognisedIncrease: M,
    closingCarryingAmount: M,
    impairmentAllowance: M,
    claims: { classification, remeasurement },
  };
  const context = { scope: "heldForSale", language, teaching, input: widestInput, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the seven branches. */
function heldForSaleStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teaching, branch)),
      );
  return bounds;
}

describe("demoHeldForSale", () => {
  it("the sample: the facts, the write-down, the reversal, the allowance, then the principles", () => {
    const zh = answer("zh", fa33.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expectInOrder(zh, [
      "原值 1,000,000.00，累计折旧 400,000.00，划分前已计提的减值 50,000.00，账面价值 550,000.00；划分时公允价值 520,000.00，出售费用 20,000.00，净额 500,000.00；资产负债表日公允价值 540,000.00，出售费用 15,000.00，净额 525,000.00。",
      "划分为持有待售时减记 50,000.00，确认资产减值损失。划分后账面价值 500,000.00。",
      "在划分后确认的减值内转回 25,000.00，计入当期损益。期末账面价值 525,000.00。",
      "持有待售资产减值准备期末余额 25,000.00。",
      "会计原理：",
      ...principle.zh,
    ]);
    expectInOrder(answer("en", fa33.inputs), [
      "Cost 1,000,000.00, accumulated depreciation 400,000.00, earlier impairment 50,000.00: book value 550,000.00.",
      "At classification it is written down by 50,000.00, an impairment loss.",
      "25,000.00 is reversed within the impairment recognised since classification, through profit or loss.",
      "The allowance's closing balance is 25,000.00.",
      "Accounting principles: ",
      ...principle.en,
    ]);
  });

  it("a reverses 50,000.00 and leaves 35,000.00 unrecognised; e only leaves it unrecognised", () => {
    expect(answer("zh", cases.capped.inputs)).toContain(
      "在划分后确认的减值内转回 50,000.00；账面价值以划分时的 550,000.00 为限，净额增加中 35,000.00 不确认。",
    );
    expect(answer("en", cases.capped.inputs)).toContain(
      "50,000.00 is reversed within the impairment since classification. The carrying amount is capped at 550,000.00, its amount at classification; 35,000.00 of the increase is not recognised.",
    );
    expect(answer("zh", cases.cappedWithoutImpairment.inputs)).toContain(
      "划分时账面价值不高于公允价值减去出售费用后的净额，不减记。划分后账面价值 550,000.00。账面价值以划分时的 550,000.00 为限，净额增加中 35,000.00 不确认。",
    );
  });

  it("b writes down 35,000.00 more; c and f say no adjustment without an amount", () => {
    expect(answer("zh", cases.impairment.inputs)).toContain(
      "资产负债表日继续减记 35,000.00，确认资产减值损失。期末账面价值 465,000.00。",
    );
    expect(answer("en", cases.impairment.inputs)).toContain(
      "At the reporting date it is written down by a further 35,000.00, an impairment loss.",
    );
    for (const input of [cases.unchanged.inputs, cases.neither.inputs])
      expect(answer("zh", input)).toContain("资产负债表日净额等于账面价值，不调整。期末账面价值");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(heldForSaleContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa33.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa33.inputs, false)).not.toContain("会计原理");
    for (const sentence of principle.zh)
      expect(answer("zh", fa33.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.capped.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", cases.capped.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    const widest = [cases.widestReversal, cases.widestImpairment, cases.widestUnrecognised];
    for (const { inputs } of widest)
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = heldForSaleStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-33 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 7 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "heldForSale");
    if (!entry?.claim) throw new Error("heldForSale is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as HeldForSaleInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
