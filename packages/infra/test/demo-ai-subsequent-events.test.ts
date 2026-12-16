import {
  type AiInterpretContext,
  aiInterpretLimits,
  type SubsequentEventsInput,
} from "@erp/core/application";
import { fa34Contrasts as cases, fa34SubsequentEvents as fa34 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/subsequent-events.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { NEVER, subsequentEventsContext } from "./support/demo-answer-cases-subsequent-events.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/subsequent-events-claim-patterns.ts";

// FAMA-66 (D1261) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-fa-s72-subsequent-events.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: SubsequentEventsInput, teaching = true) =>
  demoInterpretAnswer({
    ...subsequentEventsContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: SubsequentEventsInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa34.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, SubsequentEventsInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段对照), sentence by sentence. */
const teaching = {
  zh: [
    "判断调整与否，看资产负债表日是否已存在该状况，而不是看事项何时发生。",
    "调整事项的损益通过以前年度损益调整，扣除所得税影响后结转利润分配，先调整盈余公积，其余调整未分配利润。",
    "本页假定判决在报告年度所得税汇算清缴之前，赔偿可在报告年度税前扣除。",
  ],
  en: [
    "Whether to adjust depends on whether the condition existed at the reporting date, not on when the event happened.",
    "An adjusting event's profit or loss goes through the prior-year profit and loss adjustment and, after its income tax effect, is carried to profit distribution: the surplus reserve first, the rest to retained earnings.",
    "This page assumes the judgment comes before the reporting year's annual income tax filing, so the settlement is deductible in the reporting year.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1261 宽度): each typed amount at M, each
 * rate at 100.00 and each shown figure at −M (15 characters), under each of the four branches.
 */
const M = "999999999.99";
const widestInput = {
  conditionExisted: "yes",
  recognisedProvision: M,
  settlement: M,
  taxRate: "100.00",
  reserveRate: "100.00",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [classification, effect] = branch.split(" ") as [never, never];
  const result = {
    lossAdjustment: `-${M}`,
    taxExpenseReduction: `-${M}`,
    netProfitReduction: `-${M}`,
    surplusReserveReduction: `-${M}`,
    retainedEarningsReduction: `-${M}`,
    claims: { classification, effect },
  };
  const context = {
    scope: "subsequentEvents",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches. */
function subsequentEventsStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false])
      bounds[`${language}${teachingOn ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teachingOn, branch)),
      );
  return bounds;
}

describe("demoSubsequentEvents", () => {
  it("the sample: the facts, the claims, the four changes, then the teaching paragraph", () => {
    const zh = answer("zh", fa34.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expectInOrder(zh, [
      "已确认的预计负债 800,000.00，判决赔偿额 1,000,000.00，所得税税率 25.00%，法定盈余公积提取比例 10.00%。",
      "资产负债表日已存在该状况，属于调整事项，调整报告年度报表。",
      "判决额高于已确认的预计负债，报告年度损失调增 200,000.00。",
      "所得税费用调减 50,000.00，净利润调减 150,000.00，盈余公积调减 15,000.00，未分配利润调减 135,000.00；",
      "会计原理：",
      ...teaching.zh,
      "本页只计算，不记账。",
    ]);
    expectInOrder(answer("en", fa34.inputs), [
      "Provision recognised 800,000.00, settlement 1,000,000.00, income tax rate 25.00%, statutory surplus reserve rate 10.00%.",
      "so this is an adjusting event",
      "the reporting year's loss increases by 200,000.00.",
      "Income tax expense decreases by 50,000.00, net profit by 150,000.00, the surplus reserve by 15,000.00 and retained earnings by 135,000.00;",
      "Accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
  });

  it("a quotes the decrease unsigned in the claim and signed in the changes", () => {
    const zh = answer("zh", cases.lossDecrease.inputs);
    expect(zh).toContain("报告年度损失调减 200,000.00。");
    expect(zh).toContain("所得税费用调减 \u221250,000.00，净利润调减 \u2212150,000.00");
  });

  it("c says non-adjusting, only disclosed, and ends with the facts and that one sentence", () => {
    const zh = answer("zh", cases.nonAdjusting.inputs, false);
    expect(zh.endsWith("不调整报告年度报表，只在附注中披露。")).toBe(true);
    expect(zh).not.toMatch(/调增|调减/u);
    const en = answer("en", cases.nonAdjusting.inputs, false);
    expect(en.endsWith("only disclosed in the notes.")).toBe(true);
    expect(en).not.toMatch(/increases|decreases/u);
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(subsequentEventsContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa34.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa34.inputs, false)).not.toContain("会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", fa34.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.noChange.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3, cases.w4])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = subsequentEventsStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-34 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 4 reachable branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "subsequentEvents");
    if (!entry?.claim) throw new Error("subsequentEvents is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as SubsequentEventsInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
