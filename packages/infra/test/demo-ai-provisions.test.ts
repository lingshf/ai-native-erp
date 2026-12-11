import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ProvisionInput,
} from "@erp/core/application";
import { fa24Contrasts as cases, fa24Inputs } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { degenerateRange, provisionsResult } from "./support/demo-answer-cases-provisions.ts";

// FAMA-48 (D1141 ⑤) AC 4: the demo answer says each sentence of the claim list only when
// `provisionsClaims` says it holds, in both languages, with and without the principles, and
// never says a forbidden claim (S60 rule 23).
const answer = (language: "zh" | "en", input: ProvisionInput, teaching = false) =>
  demoInterpretAnswer({
    scope: "provisions",
    teaching,
    language,
    input,
    result: provisionsResult(input),
  } satisfies AiInterpretContext);
const everyAnswer = (input: ProvisionInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: ProvisionInput, ...claims: RegExp[]) => {
  for (const text of everyAnswer(input))
    for (const claim of claims) expect(text).not.toMatch(claim);
};
const alwaysIn = (input: ProvisionInput, ...claims: RegExp[]) => {
  for (const text of everyAnswer(input)) for (const claim of claims) expect(text).toMatch(claim);
};

const RECOGNISE = /确认预计负债。|so a provision is recognised/u;
const DISCLOSE = /作为或有负债披露|it is disclosed as a contingent liability/u;
const NONE = /既不确认也不披露|neither recognised nor disclosed/u;
const MOST_LIKELY = /\d 元取最可能结果|\d is the most likely outcome/u;
const EXPECTED = /\d 元是各结果的期望值|\d is the expected value/u;
const MIDPOINT = /\d 元是区间中点|\d is the midpoint/u;
const DISCOUNTED = /按现值计量|Measured at present value/u;
const INTEREST = /第一年利息|first year's interest is/u;
const ASSET = /单独确认资产 \d|recognised separately/u;
const CAPPED = /补偿资产以预计负债的账面金额为上限|capped at the provision's carrying amount/u;
const CERTAIN = /区间上下限相等|ends of the range are equal/u;
const NO_EFFECT = /折现后金额按分舍入仍等于|does not change the amount at cent precision/u;
const REMOTE = /无需计量最佳估计数|no best estimate needs to be measured/u;
/** AUDIT-12 (D1161) FA24-4: C = E = 0.50 at 1% for a year, yet 0.01 of interest. */
const halfAtOnePercent: ProvisionInput = {
  ...fa24Inputs,
  mode: "single",
  outcomes: [{ amount: "0.50", probability: "100" }],
  years: "1",
  rate: "1",
};
const forbidden = [
  /或有负债[^。]*(确认|计入|列入)|contingent liabilit[^.]*(recognised|balance sheet)/u,
  /(?<!不)从预计负债中扣减|冲减预计负债|(?<!not )deducted from the provision/u,
  /结果[^。]*概率[^。]*决定|outcome probabilities decide/u,
];

describe("demoProvisions", () => {
  it("case 1 (sample): recognised at its expected value, discounted, with a separate asset", () => {
    const zh = answer("zh", fa24Inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("流出可能性 90% 高于 50%");
    expect(zh).toContain("最佳估计数 105000.00 元是各结果的期望值");
    expect(zh).toContain("账面金额 100000.00 元低于最佳估计数，第一年利息 5000.00 元");
    expect(answer("en", fa24Inputs)).toContain("an asset of 30000.00 is recognised separately");
    alwaysIn(fa24Inputs, RECOGNISE, EXPECTED, DISCOUNTED, INTEREST, ASSET);
    neverIn(fa24Inputs, DISCLOSE, NONE, CAPPED, /20%/u);
  });

  it("answers in order: tier, estimate, discounting, reimbursement", () => {
    for (const text of everyAnswer(fa24Inputs)) {
      const at = [RECOGNISE, EXPECTED, DISCOUNTED, ASSET].map((claim) => text.search(claim));
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });

  it.each(["disclosedAtFifty", "disclosedAboveFive"] as const)(
    "%s: disclosed, never recognised or measured",
    (key) => {
      alwaysIn(cases[key].inputs, DISCLOSE);
      neverIn(cases[key].inputs, RECOGNISE, NONE, DISCOUNTED, INTEREST, ASSET, CAPPED);
    },
  );

  it("noneAtFive: neither recognised nor disclosed", () => {
    alwaysIn(cases.noneAtFive.inputs, NONE);
    neverIn(cases.noneAtFive.inputs, RECOGNISE, DISCLOSE, DISCOUNTED, INTEREST, ASSET);
  });

  it.each([
    ["single", MOST_LIKELY],
    ["population", EXPECTED],
    ["midpoint", MIDPOINT],
  ] as const)("%s: only its own basis", (key, basis) => {
    alwaysIn(cases[key].inputs, basis);
    neverIn(cases[key].inputs, ...[MOST_LIKELY, EXPECTED, MIDPOINT].filter((b) => b !== basis));
  });

  // AUDIT-07 (D1157) FA24-6: equal ends make the amount certain, never "each point as likely".
  it("a degenerate range says the amount is certain, never the midpoint sentence", () => {
    expect(answer("zh", degenerateRange)).toContain(
      "区间上下限相等，金额确定为 100000.00 元，即最佳估计数。",
    );
    expect(answer("en", degenerateRange)).toContain(
      "The low and high ends of the range are equal, so the amount is certain: the best estimate is 100000.00.",
    );
    neverIn(degenerateRange, MIDPOINT, /可能性相同|as likely as any other/u);
    neverIn(cases.midpoint.inputs, CERTAIN);
    neverIn(fa24Inputs, CERTAIN);
  });

  it("zeroYears: no present value and no interest", () => {
    neverIn(cases.zeroYears.inputs, DISCOUNTED, INTEREST);
  });

  // AUDIT-12 (D1161) FA24-4: C = E at cent precision with n > 0 is still measured at present
  // value; the interest is not what decides it (the 0.50 case has 0.01).
  it.each([
    ["zeroRate", cases.zeroRate.inputs, "105000.00", "0.00"],
    ["smallestMidpoint", cases.smallestMidpoint.inputs, "0.02", "0.00"],
    ["0.50 at 1%", halfAtOnePercent, "0.50", "0.01"],
  ] as const)("%s: discounting has no effect at cent precision", (_name, input, c, i) => {
    expect(answer("zh", input)).toContain(
      `按现值计量，但折现后金额按分舍入仍等于最佳估计数：账面金额 ${c} 元，第一年利息 ${i} 元。`,
    );
    expect(answer("en", input)).toContain(
      `Measured at present value, but discounting does not change the amount at cent precision: the carrying amount is ${c}, the same as the best estimate; the first year's interest is ${i}.`,
    );
    neverIn(
      input,
      /低于最佳估计数|is below the best estimate|没有利息需要确认|no interest to recognise/u,
    );
  });

  it.each([
    ["sample", fa24Inputs],
    ["zeroYears", cases.zeroYears.inputs],
    ["noneAtFive", cases.noneAtFive.inputs],
  ] as const)("%s: never says discounting has no effect", (_name, input) => {
    neverIn(input, NO_EFFECT);
  });

  // AUDIT-12 (D1161) FA24-3: a remote outflow measures nothing; E is for reference only.
  it.each([
    ["noneAtFive", cases.noneAtFive.inputs],
    ["likelihood 0", { ...fa24Inputs, likelihood: "0" }],
  ] as const)("%s: no best estimate is measured", (_name, input) => {
    expect(answer("zh", input)).toContain(
      "流出属于极小可能，无需计量最佳估计数；按页面口径算出的 105000.00 元仅供参考。",
    );
    expect(answer("en", input)).toContain(
      "As the outflow is remote, no best estimate needs to be measured; the 105000.00 computed here is shown for reference only.",
    );
    neverIn(input, EXPECTED);
  });

  it.each([
    ["sample", fa24Inputs],
    ["disclosedAtFifty", cases.disclosedAtFifty.inputs],
  ] as const)("%s: keeps the expected value sentence", (_name, input) => {
    alwaysIn(input, EXPECTED);
    neverIn(input, REMOTE);
  });

  it("the widest discountNoEffect answer fits D990's limit", () => {
    const widest = { ...cases.largest.inputs, rate: "0" };
    for (const text of everyAnswer(widest)) {
      expect(text).toMatch(NO_EFFECT);
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
  });

  it("notCertainAtNinetyFive: no reimbursement asset; capped: the asset is capped", () => {
    neverIn(cases.notCertainAtNinetyFive.inputs, ASSET, CAPPED);
    alwaysIn(cases.capped.inputs, ASSET, CAPPED);
  });

  it("never makes a forbidden claim", () => {
    const inputs = [fa24Inputs, ...Object.values(cases).map(({ inputs }) => inputs)];
    for (const input of inputs.filter((input) => input !== cases.tie.inputs))
      neverIn(input, ...forbidden);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa24Inputs, true)).toContain("会计原理");
    expect(answer("zh", fa24Inputs, false)).not.toContain("会计原理");
  });
});
