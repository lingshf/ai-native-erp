import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ErrorCorrectionInput,
} from "@erp/core/application";
import { fa35Contrasts as cases, fa35ErrorCorrection as fa35 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/error-correction.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  errorCorrectionContext,
  NEVER,
  NEVER_FOR,
} from "./support/demo-answer-cases-error-correction.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/error-correction-claim-patterns.ts";

// FAMA-67 (D1263) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-fa-s72-error-correction.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: ErrorCorrectionInput, teaching = true) =>
  demoInterpretAnswer({
    ...errorCorrectionContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: ErrorCorrectionInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa35.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, ErrorCorrectionInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段对照), sentence by sentence. */
const teaching = {
  zh: [
    "差错是否重要决定更正方法：重要的前期差错追溯重述，不重要的计入发现当期的损益。",
    "追溯重述时，费用调整额先扣除所得税影响，净影响按法定比例调整年初盈余公积，其余调整年初未分配利润；本期更正时年初留存收益不调整，盈余公积在年末按本年净利润提取，所以这两项为 0。",
    "本页假定该费用可在税前扣除。",
  ],
  en: [
    "Whether the error is material decides the method: a material prior-period error is restated retrospectively, an immaterial one is corrected in the profit or loss of the period it is found.",
    "In a restatement the expense adjustment is first reduced by its income tax effect, and the net effect reduces the opening surplus reserve at the statutory rate and the rest the opening undistributed profit; in a current-period correction opening retained earnings are not adjusted and the surplus reserve is set aside at year end from this year's net profit, so these two figures are 0.",
    "This page assumes the expense is deductible for income tax.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1263 宽度): each typed amount at M, each
 * rate at 100.00 and each shown figure at −M (15 characters), under each of the six branches.
 */
const M = "999999999.99";
const widestInput = {
  material: "yes",
  recordedExpense: M,
  correctExpense: M,
  taxRate: "100.00",
  reserveRate: "100.00",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [method, effect] = branch.split(" ") as [never, never];
  const result = {
    expenseAdjustment: `-${M}`,
    taxExpenseReduction: `-${M}`,
    netProfitReduction: `-${M}`,
    surplusReserveReduction: `-${M}`,
    retainedEarningsReduction: `-${M}`,
    claims: { method, effect },
  };
  const context = {
    scope: "errorCorrection",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the six branches. */
function errorCorrectionStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false])
      bounds[`${language}${teachingOn ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teachingOn, branch)),
      );
  return bounds;
}

describe("demoErrorCorrection", () => {
  it("the sample: the facts, the claims, the four changes, then the teaching paragraph", () => {
    const zh = answer("zh", fa35.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expectInOrder(zh, [
      "原已确认的费用 0.00，应确认的费用 500,000.00，所得税税率 25.00%，法定盈余公积提取比例 10.00%。",
      "该前期差错重要，采用追溯重述法：",
      "应确认的费用比原已确认的多 500,000.00，前期利润多计 500,000.00（税前）。",
      "所得税费用调减 125,000.00，净利润调减 375,000.00，年初盈余公积调减 37,500.00，年初未分配利润调减 337,500.00；",
      "会计原理：",
      ...teaching.zh,
      "本页只计算，不记账。",
    ]);
    expectInOrder(answer("en", fa35.inputs), [
      "Expense recorded 0.00, expense that should have been recorded 500,000.00, income tax rate 25.00%, statutory surplus reserve rate 10.00%.",
      "so it is restated retrospectively",
      "was overstated by 500,000.00.",
      "Income tax expense decreases by 125,000.00, net profit by 375,000.00, the opening surplus reserve by 37,500.00 and the opening undistributed profit by 337,500.00;",
      "Accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
  });

  it("a quotes the difference unsigned in the claim and signed in the changes", () => {
    const zh = answer("zh", cases.profitUnderstated.inputs);
    expect(zh).toContain("前期利润少计 300,000.00（税前）。");
    expect(zh).toContain("所得税费用调减 \u221275,000.00，净利润调减 \u2212225,000.00");
  });

  it("c corrects in this period: its tax and net profit, never the opening retained earnings", () => {
    const zh = answer("zh", cases.immaterial.inputs, false);
    expect(zh).toContain("该前期差错不重要，不追溯重述，直接计入本期损益，年初留存收益不调整。");
    expect(zh).toContain("本期所得税费用调减 125,000.00，本期净利润调减 375,000.00；");
    expect(zh).not.toMatch(/年初盈余公积调减|年初未分配利润调减/u);
    const en = answer("en", cases.immaterial.inputs, false);
    expect(en).toContain("This period's income tax expense decreases by 125,000.00");
    expect(en).not.toMatch(/opening surplus reserve by|opening undistributed profit by/u);
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(errorCorrectionContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
      expect(text).not.toMatch(NEVER_FOR[errorCorrectionContext(input).result.claims.method]);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa35.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa35.inputs, false)).not.toContain("会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", fa35.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.noDifference.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3, cases.w4])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = errorCorrectionStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-35 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 6 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "errorCorrection");
    if (!entry?.claim) throw new Error("errorCorrection is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ErrorCorrectionInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
