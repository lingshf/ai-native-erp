import {
  type AiInterpretContext,
  aiInterpretLimits,
  type DefinedBenefitPlanInput,
  definedBenefitPlanClaimValues,
} from "@erp/core/application";
import {
  fa41Contrasts as cases,
  fa41DefinedBenefitPlan as fa41,
  withFa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  definedBenefitPlanContext,
  definedBenefitPlanResult,
  NEVER,
} from "./support/demo-answer-cases-defined-benefit-plan.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/defined-benefit-plan-claim-patterns.ts";

// FAMA-84 (D1326) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama84.out.txt prints the sample and a;
// each claim value's sentence and each wording of its two parts appear only in their own cases,
// with and without the teaching paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-fa-s81-defined-benefit-plan.test.ts.
type Language = "zh" | "en";
type Remeasurement = (typeof definedBenefitPlanClaimValues.remeasurement)[number];
const answer = (language: Language, input: DefinedBenefitPlanInput, teaching = true) =>
  demoInterpretAnswer({
    ...definedBenefitPlanContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: DefinedBenefitPlanInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** Every fixed case, and one with no actuarial gain or loss for the obligation's third wording. */
const named = [
  ["sample", fa41.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
  ["no actuarial gain or loss", withFa41({ closingObligation: "1110" })],
] as [string, DefinedBenefitPlanInput][];
const { remeasurement: everyRemeasurement } = definedBenefitPlanClaimValues;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n会计原理：设定受益计划的净负债等于设定受益义务现值减计划资产公允价值。当期服务成本与净利息（期初净负债乘以折现率，即利息费用减利息收入）计入当期损益。精算利得或损失与计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不得转入损益。本页只计算，不记账。",
  en: "\n\nAccounting principles: The net defined benefit liability is the present value of the obligation less the fair value of plan assets. Service cost and net interest (the opening net liability times the discount rate) go to profit or loss. Actuarial gains and losses and the return on plan assets excluding interest income are remeasurements, in other comprehensive income and never reclassified. Nothing is posted.",
};

/** The facts and profit or loss sentences; the sample and a differ only in A1 and NL1. */
const facts = {
  zh: (closingAssets: string) =>
    `义务期初 1,000.00、期末 1,150.00；计划资产期初 800.00、期末 ${closingAssets}；折现率 5.00%；当期服务成本 120.00；缴存额 100.00；支付的福利 60.00。`,
  en: (closingAssets: string) =>
    `Obligation 1,000.00 to 1,150.00; plan assets 800.00 to ${closingAssets}; discount rate 5.00%; service cost 120.00; contributions 100.00; benefits paid 60.00.`,
};
const profitOrLoss = {
  zh: (closing: string) =>
    `计入当期损益 130.00：服务成本 120.00 加净利息 10.00（利息费用 50.00 减利息收入 40.00）；期末净负债 ${closing}。`,
  en: (closing: string) =>
    `Profit or loss bears 130.00: service cost 120.00 plus net interest 10.00 (50.00 interest cost less 40.00 interest income); closing net liability ${closing}.`,
};

/** recompute-fama84.out.txt: the sample and a, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: fa41.inputs,
    lengths: [403, 986],
    zh: [
      facts.zh("870.00"),
      profitOrLoss.zh("280.00"),
      "重新计量为损失 50.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报比利息收入少 10.00。",
    ],
    en: [
      facts.en("870.00"),
      profitOrLoss.en("280.00"),
      "Remeasurements are a loss of 50.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned 10.00 less than interest income.",
    ],
  },
  {
    name: "a",
    input: cases.gain.inputs,
    lengths: [403, 986],
    zh: [
      facts.zh("930.00"),
      profitOrLoss.zh("220.00"),
      "重新计量为利得 10.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报比利息收入多 50.00。",
    ],
    en: [
      facts.en("930.00"),
      profitOrLoss.en("220.00"),
      "Remeasurements are a gain of 10.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned 50.00 more than interest income.",
    ],
  },
] as const;

const WIDEST = "999999999.99";
/** 3,999,999,999.96: wider than any legal remeasurement amount (D1326 D990). */
const WIDER = "3999999999.96";
const signs = ["up", "down", "zero"] as const;
const amountOf = (sign: (typeof signs)[number]) =>
  sign === "zero" ? "0.00" : `${sign === "down" ? "-" : ""}${WIDER}`;

/** Every placeholder as wide as the renderer can quote it (D1326 D990, recompute-fama84.py). */
function lengthOf(
  language: Language,
  teaching: boolean,
  remeasurement: Remeasurement,
  [obligation, assets]: readonly [(typeof signs)[number], (typeof signs)[number]],
) {
  const fields = Object.keys(fa41.inputs).map((field) => [field, WIDEST]);
  const input = { ...Object.fromEntries(fields), discountRate: "100.00" };
  const oci = { loss: `-${WIDER}`, gain: WIDER, none: "0.00" }[remeasurement];
  const result = {
    interestCost: WIDEST,
    interestIncome: WIDEST,
    netInterest: WIDEST,
    profitOrLoss: "1999999999.98",
    expectedObligation: WIDEST,
    actuarialLoss: amountOf(obligation),
    expectedAssets: WIDEST,
    returnExcludingInterest: amountOf(assets),
    otherComprehensiveIncome: oci,
    openingNetLiability: WIDEST,
    closingNetLiability: WIDEST,
    claims: { remeasurement },
  };
  const context = { scope: "definedBenefitPlan", language, teaching, input, result } as const;
  return demoInterpretAnswer(context as AiInterpretContext).length;
}

describe("demoDefinedBenefitPlan", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("the inputs are quoted normalised, 0870 and 870.0 as 870.00, 5 as 5.00", () => {
    const [quoted] = printed[0].zh;
    expect(answer("zh", withFa41({ closingAssets: "0870" }))).toContain(quoted);
    expect(answer("zh", withFa41({ closingAssets: "870.0", discountRate: "5" }))).toContain(quoted);
  });

  it("w1 and w2 group the figures and quote them without a sign", () => {
    expect(answer("en", cases.w1.inputs)).toContain(
      "an actuarial gain of 2,999,999,999.96 on the obligation; plan assets returned exactly interest income.",
    );
    expect(answer("zh", cases.w2.inputs)).toContain("计划资产回报比利息收入少 2,999,999,999.97。");
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs)) expect(text).not.toMatch(/[-\u2212]\d/u);
  });

  it.each(named)("%s says only its own claim's words", (_, input) => {
    const { said, unsaid } = claimExpectations(definedBenefitPlanResult(input));
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoDefinedBenefitPlan teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa41.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa41.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.gain.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every claim value and part wording at the widest fits", () => {
    for (const { inputs } of [cases.w1, cases.w2])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const parts = signs.flatMap((obligation) =>
      signs.map((assets) => [obligation, assets] as const),
    );
    const bounds: Record<string, number> = {};
    const widest: Record<string, string[]> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = everyRemeasurement.map((value) =>
          Math.max(...parts.map((part) => lengthOf(language, teaching, value, part))),
        );
        bounds[key] = Math.max(...lengths);
        widest[key] = everyRemeasurement.filter((_, at) => lengths[at] === bounds[key]);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-41 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama84.py): loss widest, equal to gain; margin 73.
    expect(bounds).toEqual({ "zh+principles": 544, zh: 408, "en+principles": 1127, en: 714 });
    const lossAndGain = ["loss", "gain"];
    expect(widest).toEqual({
      "zh+principles": lossAndGain,
      zh: lossAndGain,
      "en+principles": lossAndGain,
      en: lossAndGain,
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(73);
  });

  it("D990: the search's starts cover all 3 claim values and each part's 3 wordings", () => {
    const entry = searchEntries.find(({ scope }) => scope === "definedBenefitPlan");
    if (!entry?.claim) throw new Error("definedBenefitPlan is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) =>
      definedBenefitPlanResult(inputs as DefinedBenefitPlanInput),
    );
    const sign = (amount: string) =>
      amount.startsWith("-") ? "down" : amount === "0.00" ? "zero" : "up";
    const seen = (read: (result: (typeof starts)[number]) => string) =>
      [...new Set(starts.map(read))].sort();
    expect(seen(({ claims }) => claims.remeasurement)).toEqual([...everyRemeasurement].sort());
    expect(seen(({ actuarialLoss }) => sign(actuarialLoss))).toEqual([...signs].sort());
    expect(seen(({ returnExcludingInterest }) => sign(returnExcludingInterest))).toEqual(
      [...signs].sort(),
    );
  });
});
