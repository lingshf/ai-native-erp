import type { AiInterpretContext, SupportAllocationInput } from "@erp/core/application";
import { ma17Contrasts as cases, ma17SupportAllocation as ma17 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { supportAllocationResult } from "./support/demo-answer-cases-support-allocation.ts";

// FAMA-42 (D1120) AC 4: the demo answer quotes the context's own figures in both languages and
// says each sentence of the claim list only on its own condition; every counterexample input is
// checked in both languages, with and without the principles (S58 rule 7).
const answer = (language: "zh" | "en", input: SupportAllocationInput, teaching = false) =>
  demoInterpretAnswer({
    scope: "supportAllocation",
    teaching,
    language,
    input,
    result: supportAllocationResult(input),
  } satisfies AiInterpretContext);
const everyAnswer = (input: SupportAllocationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: SupportAllocationInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).not.toMatch(claim);
};

const ALL_SAME = /三种方法结果相同|All three methods give the same/u;
const PAIR_SAME = /法结果相同|give the same result/u;
const DIRECT_IGNORES = /直接分配法忽略|direct method ignores/u;
const STEP_IGNORES = /被忽略|is ignored/u;
const ABOVE_COST = /高于其原始费用|is above its cost/u;
const WIDEST = /差异最大|differ most/u;
const BEST = /最准确|最精确|most accurate|most precise/iu;
const ORDER = /顺序(会|不)?(改变|影响)|order (changes|does not change|matters)/iu;
const EVEN = /平均|均分|evenly|equally/iu;
const everyInput = [ma17.inputs, ...Object.values(cases).map(({ inputs }) => inputs)];

describe("demoSupportAllocation", () => {
  it("case 1 (sample): three different results, both ignored services, both totals above cost", () => {
    const zh = answer("zh", ma17.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("直接分配法：P1 55277.78 元，P2 44722.22 元");
    expect(zh).toContain("顺序分配法：P1 53111.11 元，P2 46888.89 元");
    expect(zh).toContain("交互分配法：P1 53877.55 元，P2 46122.45 元");
    expect(zh).toContain("合计都等于辅助生产费用合计 100000.00 元");
    expect(zh).toContain("直接分配法忽略了辅助部门之间相互提供的服务");
    expect(zh).toContain("顺序分配法中 S2 向已分配部门提供的 10.00% 被忽略");
    expect(zh).toContain("S1 的交互后总成本 65306.12 元高于其原始费用 60000.00 元");
    expect(zh).toContain("S2 的交互后总成本 53061.22 元高于其原始费用 40000.00 元");
    expect(zh).toContain("三种方法差异最大的是 P1、P2，相差 2166.67 元");
    expect(answer("en", ma17.inputs)).toContain("Reciprocal: P1 53877.55, P2 46122.45");
    neverIn(ma17.inputs, PAIR_SAME);
  });

  it("case 2: the other order changes only the step-down figures; still no sameness", () => {
    const zh = answer("zh", cases.powerFirst.inputs);
    expect(zh).toContain("顺序分配法：P1 56000.00 元，P2 44000.00 元");
    expect(zh).toContain("顺序分配法中 S2 向已分配部门提供的 20.00% 被忽略");
    neverIn(cases.powerFirst.inputs, PAIR_SAME);
  });

  it("case 3: no services between support departments: all three same, nothing ignored or above cost", () => {
    expect(answer("zh", cases.noMutual.inputs)).toMatch(ALL_SAME);
    expect(answer("en", cases.noMutual.inputs)).toMatch(ALL_SAME);
    for (const claim of [DIRECT_IGNORES, STEP_IGNORES, ABOVE_COST, WIDEST])
      neverIn(cases.noMutual.inputs, claim);
  });

  it("case 4: rounded once, never an even split and no services ignored", () => {
    expect(answer("zh", cases.rounding.inputs)).toContain("P1 0.01 元，P2 0.01 元，P3 0.00 元");
    for (const claim of [DIRECT_IGNORES, WIDEST]) neverIn(cases.rounding.inputs, claim);
  });

  it("case 5: three support departments, two step-down shares ignored, no sameness", () => {
    const zh = answer("zh", cases.threeServices.inputs);
    expect(zh).toContain("顺序分配法中 S2 向已分配部门提供的 20.00% 被忽略");
    expect(zh).toContain("顺序分配法中 S3 向已分配部门提供的 25.00% 被忽略");
    neverIn(cases.threeServices.inputs, ALL_SAME);
    neverIn(cases.threeServices.inputs, PAIR_SAME);
  });

  it("case 6: one-way service: only step-down and reciprocal are the same; S1 not above cost", () => {
    const zh = answer("zh", cases.oneWay.inputs);
    expect(zh).toContain("顺序分配法与交互分配法结果相同");
    expect(zh).toContain("S2 的交互后总成本 52000.00 元高于其原始费用 40000.00 元");
    expect(zh).not.toMatch(/直接分配法与/u);
    for (const claim of [ALL_SAME, STEP_IGNORES, /S1 的交互后总成本|S1's reciprocal/u])
      neverIn(cases.oneWay.inputs, claim);
  });

  it("case 7: amounts past 2⁵³ quoted exactly; direct and reciprocal the same", () => {
    const zh = answer("zh", cases.large.inputs);
    expect(zh).toContain("顺序分配法：P1 1666575011.24 元，P2 1333424988.73 元");
    expect(zh).toContain("直接分配法与交互分配法结果相同");
    expect(zh).toContain("合计都等于辅助生产费用合计 2999999999.97 元");
  });

  it("case 9: an exact total cost above its cost that shows equal is never called above", () => {
    neverIn(cases.shownEqual.inputs, ABOVE_COST);
    expect(answer("zh", cases.shownEqual.inputs)).toMatch(ALL_SAME);
  });

  it("never ranks the methods, speaks of the order's effect or of an even split", () => {
    for (const input of everyInput)
      for (const claim of [BEST, ORDER, EVEN]) neverIn(input, claim);
  });

  it("principles only when teaching", () => {
    expect(answer("zh", ma17.inputs, true)).toContain("交互后总成本只供显示，不相加");
    expect(answer("en", ma17.inputs, true)).toContain("Accounting principles");
    expect(answer("zh", ma17.inputs)).not.toContain("会计原理");
    expect(answer("en", ma17.inputs)).not.toContain("Accounting principles");
  });
});
