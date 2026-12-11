import {
  type AiInterpretContext,
  aiInterpretLimits,
  type IntangibleAssetInput,
} from "@erp/core/application";
import { fa22Contrasts as cases, fa22IntangibleAsset as fa22 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  intangibleAssetAnswerCases,
  intangibleAssetResult,
} from "./support/demo-answer-cases-intangible-asset.ts";

// FAMA-43 (D1129) AC 4: the demo answer quotes the context's own figures in both languages, first
// says whether an asset is formed and whether it is impaired, and says each sentence of the claim
// list only on its own condition; every counterexample input is checked in both languages, with
// and without the principles (S59 rule 19).
const answer = (language: "zh" | "en", input: IntangibleAssetInput, teaching = false) =>
  demoInterpretAnswer({
    scope: "intangibleAsset",
    teaching,
    language,
    input,
    result: intangibleAssetResult(input),
  } satisfies AiInterpretContext);
const everyAnswer = (input: IntangibleAssetInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: IntangibleAssetInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).not.toMatch(claim);
};

const FORMED = /形成无形资产 \d|开始摊销|is formed and amortised|starts in the month/u;
const LOSS = /发生减值|impairment of [\d.]+ arises/u;
const REAMORTISED = /重新摊销|amortised again/u;
const ABOVE = /高于账面价值|不调整|is above the carrying|no adjustment/u;
const EQUAL = /等于账面价值|不减值|equals the carrying|no impairment/u;
const EVERY_YEAR = /每年|各年|each year|every year|per year|a year/iu;
const RESEARCH_CAPITALISED =
  /研究阶段支出可以?资本化|不满足条件的开发支出计入无形资产|research spending (is|can be) capitalised/iu;
const REVERSED = /可以转回|可转回|增值|can be reversed|is reversed|revalued upward/iu;
const NEXT_MONTH = /(下个?月|次月)(开始|起)?摊销|amortis\w* from the (next|following) month/iu;
const untested = { ...fa22.inputs, impairment: null };
/** No sentence quotes `amount` as the same for every remaining year (S59 rule 19). */
const neverUniform = (input: IntangibleAssetInput, amount: string) => {
  for (const text of everyAnswer(input))
    for (const sentence of text.split(/[。；]|\. |; /u))
      if (sentence.includes(amount)) expect(sentence).not.toMatch(EVERY_YEAR);
};
const everyInput = [fa22.inputs, untested, ...Object.values(cases).map(({ inputs }) => inputs)];

describe("demoIntangibleAsset", () => {
  it("case 1 (sample): asset formed and impaired first, then the expense of year 1", () => {
    const zh = answer("zh", fa22.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("形成无形资产 1200000.00 元，从第 1 年 4 月开始摊销");
    expect(zh).toContain("无形资产当月开始摊销，不同于固定资产的次月开始折旧");
    expect(zh).toContain(
      "第 3 年年末发生减值 70000.00 元，账面价值由 870000.00 元减至 800000.00 元",
    );
    expect(zh).toContain(
      "减值后从第 4 年起，按可收回金额 800000.00 元在剩余 87 个月重新摊销；第 4 年摊销 110344.83 元",
    );
    expect(answer("en", fa22.inputs)).toContain(
      "From year 4 the recoverable amount 800000.00 is amortised again over the remaining 87 months; year 4's amortisation is 110344.83",
    );
    neverUniform(fa22.inputs, "110344.83");
    expect(zh).toContain("合计 500000.00 元");
    expect(zh).toContain("第 1 年计入损益合计 590000.00 元（含第 1 年摊销 90000.00 元）");
    expect(zh.indexOf("形成无形资产")).toBeLessThan(zh.indexOf("发生减值"));
    expect(zh.indexOf("发生减值")).toBeLessThan(zh.indexOf("计入当期损益"));
    expect(answer("en", fa22.inputs)).toContain("Year 1's expense is 590000.00");
    for (const claim of [ABOVE, EQUAL]) neverIn(fa22.inputs, claim);
  });

  it("case 3: nothing capitalised: no asset, no amortisation, only the 500,000.00 expensed", () => {
    expect(answer("zh", cases.nothingCapitalised.inputs)).toContain("没有形成无形资产");
    expect(answer("en", cases.nothingCapitalised.inputs)).toContain("No intangible asset");
    expect(answer("zh", cases.nothingCapitalised.inputs)).toContain(
      "第 1 年计入损益合计 500000.00 元。",
    );
    for (const claim of [FORMED, /资本化|capitalis/iu, LOSS])
      neverIn(cases.nothingCapitalised.inputs, claim);
  });

  it("cases 4 and 5 and an unticked test: no impairment, no re-amortisation", () => {
    for (const input of [cases.recoverableAbove.inputs, cases.recoverableEqual.inputs, untested])
      for (const claim of [LOSS, REAMORTISED]) neverIn(input, claim);
    expect(answer("zh", cases.recoverableAbove.inputs)).toContain(
      "可收回金额 900000.00 元高于账面价值 870000.00 元，不调整",
    );
    expect(answer("en", cases.recoverableAbove.inputs)).toContain("no adjustment");
    neverIn(cases.recoverableAbove.inputs, EQUAL);
    expect(answer("zh", cases.recoverableEqual.inputs)).toContain(
      "可收回金额 870000.00 元等于账面价值 870000.00 元，不减值",
    );
    expect(answer("en", cases.recoverableEqual.inputs)).toContain("no impairment");
    neverIn(cases.recoverableEqual.inputs, /高于|above/u);
    for (const claim of [ABOVE, EQUAL]) neverIn(untested, claim);
  });

  it("case 6: written off: later years are not amortised, never a re-amortisation", () => {
    expect(answer("zh", cases.fullWriteOff.inputs)).toContain("发生减值 870000.00 元");
    expect(answer("zh", cases.fullWriteOff.inputs)).toContain("剩余年份不再摊销");
    expect(answer("en", cases.fullWriteOff.inputs)).toContain("Later years are not amortised");
    for (const claim of [REAMORTISED, ABOVE, EQUAL]) neverIn(cases.fullWriteOff.inputs, claim);
  });

  it("case 7: year 1's loss is in year 1's expense and year 2's exact amortisation", () => {
    const zh = answer("zh", cases.yearOneLoss.inputs);
    expect(zh).toContain("第 1 年年末发生减值 110000.00 元");
    expect(zh).toContain(
      "减值后从第 2 年起，按可收回金额 1000000.00 元在剩余 111 个月重新摊销；第 2 年摊销 108108.11 元",
    );
    expect(answer("en", cases.yearOneLoss.inputs)).toContain("year 2's amortisation is 108108.11");
    neverUniform(cases.yearOneLoss.inputs, "108108.11");
    expect(zh).toContain("第 1 年计入损益合计 700000.00 元");
    for (const claim of [ABOVE, EQUAL]) neverIn(cases.yearOneLoss.inputs, claim);
  });

  it("D990: the widest contexts keep every distinction within the answer limit", () => {
    for (const { context } of intangibleAssetAnswerCases.filter(({ name }) =>
      /largest/u.test(name),
    ))
      for (const text of everyAnswer(context.input as IntangibleAssetInput)) {
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
        for (const claim of [FORMED, LOSS, REAMORTISED, /计入当期损益|expensed/u])
          expect(text).toMatch(claim);
      }
  });

  it("never capitalises research, reverses or revalues, or amortises from the next month", () => {
    for (const input of everyInput)
      for (const claim of [RESEARCH_CAPITALISED, REVERSED, NEXT_MONTH]) neverIn(input, claim);
  });

  it("principles only when teaching", () => {
    expect(answer("zh", fa22.inputs, true)).toContain("已确认的减值不转回");
    expect(answer("en", fa22.inputs, true)).toContain("Accounting principles");
    expect(answer("zh", fa22.inputs)).not.toContain("会计原理");
    expect(answer("en", fa22.inputs)).not.toContain("Accounting principles");
  });
});
