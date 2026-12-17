import {
  type AccountingPolicyChangeInput,
  type AiInterpretContext,
  aiInterpretLimits,
} from "@erp/core/application";
import { fa36AccountingPolicyChange as fa36, fa36Contrasts as cases } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/accounting-policy-change.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations } from "./support/accounting-policy-change-claim-patterns.ts";
import {
  accountingPolicyChangeContext,
  NEVER,
  NEVER_FOR,
} from "./support/demo-answer-cases-accounting-policy-change.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-69 (D1271) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-fa-s73-accounting-policy-change.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: AccountingPolicyChangeInput, teaching = true) =>
  demoInterpretAnswer({
    ...accountingPolicyChangeContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: AccountingPolicyChangeInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa36.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, AccountingPolicyChangeInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段对照), sentence by sentence. */
const teaching = {
  zh: [
    "累积影响数能切实可行地确定时采用追溯调整法，否则采用未来适用法。",
    "累积影响数是以前各年税前利润差异的税后合计，调整本年年初留存收益，分为盈余公积与未分配利润。",
    "本页只给所得税影响净额，假定差异全部计入损益。",
  ],
  en: [
    "Retrospective if the cumulative effect is practicable, otherwise prospective.",
    "The cumulative effect, earlier years' after-tax differences, adjusts opening retained earnings (surplus reserve and undistributed profit).",
    "Net tax effect only; all differences go through profit or loss.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1271 宽度, recompute-fama69.py): each typed
 * difference at −M, each rate at 100.00, each per-year figure at −M and C, R and U at −2M, under
 * each of the twelve branches; a prospective result leaves the first five null.
 */
const M = "999999999.99";
const TWO_M = "1999999999.98";
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [method, cumulative, current] = branch.split(" ") as [never, never, never];
  const retrospective = branch.startsWith("retrospective_application");
  const earlier = retrospective ? `-${M}` : null;
  const input = {
    practicable: retrospective ? "yes" : "no",
    earlierDifference: `-${M}`,
    priorDifference: `-${M}`,
    currentDifference: `-${M}`,
    taxRate: "100.00",
    reserveRate: "100.00",
  };
  const result = {
    earlierTaxEffect: earlier,
    priorOpeningAdjustment: earlier,
    priorTaxEffect: earlier,
    priorNetProfitAdjustment: earlier,
    cumulativeEffect: retrospective ? `-${TWO_M}` : null,
    surplusReserveAdjustment: `-${TWO_M}`,
    retainedEarningsAdjustment: `-${TWO_M}`,
    currentTaxEffect: `-${M}`,
    currentNetProfitEffect: `-${M}`,
    claims: { method, cumulative, current },
  };
  const context = {
    scope: "accountingPolicyChange",
    language,
    teaching: teachingOn,
    input,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the twelve branches. */
function accountingPolicyChangeStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false])
      bounds[`${language}${teachingOn ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teachingOn, branch)),
      );
  return bounds;
}

describe("demoAccountingPolicyChange", () => {
  it("the sample: the facts, the claims, the tax effects, then the teaching paragraph", () => {
    const zh = answer("zh", fa36.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expectInOrder(zh, [
      "累积影响数能切实可行地确定：是；税前利润差异：上年以前各年 700,000.00，上年 500,000.00，本年 200,000.00；所得税税率 25.00%，盈余公积提取比例 10.00%。",
      "累积影响数能切实可行地确定，采用追溯调整法：调整本年年初留存收益和比较报表相关数字。",
      "累积影响数（税后）为 900,000.00，本年年初留存收益调增，其中盈余公积 90,000.00、未分配利润 810,000.00。",
      "本年税前利润增加 200,000.00，所得税费用增加 50,000.00，净利润增加 150,000.00。",
      "所得税影响：上年以前各年 175,000.00，上年 125,000.00。",
      "会计原理：",
      ...teaching.zh,
      "本页只计算，不记账。",
    ]);
    expectInOrder(answer("en", fa36.inputs), [
      "Cumulative effect practicable: yes; profit-before-tax differences: earlier years 700,000.00, prior year 500,000.00, this year 200,000.00; tax rate 25.00%, reserve rate 10.00%.",
      "so the change is applied retrospectively",
      "The cumulative effect after tax is 900,000.00, raising opening retained earnings: surplus reserve 90,000.00, undistributed profit 810,000.00.",
      "This year profit before tax rises by 200,000.00, tax expense by 50,000.00 and net profit by 150,000.00.",
      "Tax effect: earlier years 175,000.00, prior year 125,000.00.",
      "Accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
  });

  it("never reads out N0 or N1, which are on the page only", () => {
    for (const text of everyAnswer(fa36.inputs)) {
      expect(text).not.toContain("525,000.00");
      expect(text).not.toContain("375,000.00");
    }
  });

  it("a quotes the cumulative decrease unsigned in the claim and signed in the facts", () => {
    const zh = answer("zh", cases.cumulativeDecrease.inputs);
    expect(zh).toContain(
      "累积影响数（税后）为减少 600,000.00，本年年初留存收益调减，其中盈余公积 60,000.00、未分配利润 540,000.00。",
    );
    expect(zh).toContain("上年以前各年 \u2212900,000.00，上年 100,000.00");
    expect(zh).toContain("所得税影响：上年以前各年 \u2212225,000.00，上年 25,000.00。");
  });

  it("c applies prospectively: no cumulative amount and no tax effects", () => {
    const zh = answer("zh", cases.prospective.inputs, false);
    expect(zh).toContain("累积影响数能切实可行地确定：否；");
    expect(zh).toContain(
      "累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。以前各年的差异不追溯。",
    );
    expect(zh).toContain(
      "本年税前利润增加 200,000.00，所得税费用增加 50,000.00，净利润增加 150,000.00。",
    );
    expect(zh).not.toMatch(/累积影响数（税后）|所得税影响：/u);
    const en = answer("en", cases.prospective.inputs, false);
    expect(en).toContain("Cumulative effect practicable: no;");
    expect(en).toContain("Earlier years' differences are not carried back.");
    expect(en).not.toMatch(/The cumulative effect after tax|Tax effect: /u);
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = accountingPolicyChangeContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
      expect(text).not.toMatch(NEVER_FOR[claims.method]);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa36.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa36.inputs, false)).not.toContain("会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", fa36.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.noDifference.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3, cases.w4])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = accountingPolicyChangeStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-36 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama69.py), all at retrospective, decrease, increase.
    expect(bounds).toEqual({ "zh+principles": 511, zh: 393, "en+principles": 1101, en: 777 });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 12 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "accountingPolicyChange");
    if (!entry?.claim) throw new Error("accountingPolicyChange is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as AccountingPolicyChangeInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
