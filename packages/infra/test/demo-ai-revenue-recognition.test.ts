import type { AiInterpretContext, RevenueRecognitionInput } from "@erp/core/application";
import { fa21Contrasts as cases, fa21RevenueRecognition as fa21 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { revenueRecognitionResult } from "./support/demo-answer-cases-revenue-recognition.ts";

// FAMA-41 (D1103) AC 4: the demo answer quotes the context's own figures in both languages and
// says each sentence of the claim list only on its own condition; every counterexample input is
// checked in both languages, with and without the principles (S57 rule 7).
const answer = (language: "zh" | "en", input: RevenueRecognitionInput, teaching = false) =>
  demoInterpretAnswer({
    scope: "revenueRecognition",
    teaching,
    language,
    input,
    result: revenueRecognitionResult(input),
  } satisfies AiInterpretContext);
const everyAnswer = (input: RevenueRecognitionInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: RevenueRecognitionInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).not.toMatch(claim);
};

const DISCOUNT = /折扣按单独售价比例分摊|discount is shared/u;
const PREMIUM = /交易价格高于单独售价合计|price exceeds their total/u;
const ALL_RECOGNISED = /已全部确认|all of its allocation/u;
const LIABILITY = /合同负债|contract liability/u;
const ASSET_OR_RECEIVABLE = /合同资产|应收|contract asset|receivable/u;
const EQUAL = /相等|are equal/u;
const NO_BALANCE =
  /无合同余额|没有合同负债|没有应收|no contract balance|no contract liability|no receivable/iu;
const ASSUMPTION_ZH = "假设截至期末没有已到期但未收的对价，即客户的无条件付款义务都已付清。";
const ASSUMPTION_EN = "Assuming no consideration is due but unpaid at the period end";
const RIGHT_ZH = "差额为合同资产或应收账款，取决于收款权是否只随时间流逝而成为无条件";
const RIGHT_EN =
  "a contract asset or a receivable, depending on whether the right to consideration";

describe("demoRevenueRecognition", () => {
  it("case 1 (sample): allocation, the discount and a contract liability under assumption S", () => {
    const zh = answer("zh", fa21.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("第 1 项 66666.67 元，第 2 项 8333.33 元，第 3 项 25000.00 元");
    expect(zh).toContain("单独售价合计高出 20000.00 元，这一折扣按单独售价比例分摊到各项");
    expect(zh).toContain("进度 50.00%，确认 4166.67 元");
    expect(zh).toContain("累计确认收入 77083.34 元，已收对价 90000.00 元，差额 12916.66 元");
    expect(zh).toContain(`${ASSUMPTION_ZH}这 12916.66 元为合同负债`);
    const en = answer("en", fa21.inputs);
    expect(en).toContain(ASSUMPTION_EN);
    expect(en).toContain("the 12916.66 is a contract liability");
    for (const claim of [PREMIUM, ASSET_OR_RECEIVABLE, EQUAL]) neverIn(fa21.inputs, claim);
  });

  it("case 2: no discount sentence; recognised exceeds received with the right wording", () => {
    neverIn(cases.noDiscount.inputs, DISCOUNT);
    neverIn(cases.noDiscount.inputs, LIABILITY);
    const zh = answer("zh", cases.noDiscount.inputs);
    expect(zh).toContain(ASSUMPTION_ZH);
    expect(zh).toContain(RIGHT_ZH);
    const en = answer("en", cases.noDiscount.inputs);
    expect(en).toContain(ASSUMPTION_EN);
    expect(en).toContain(RIGHT_EN);
  });

  it("case 3: ties to the first rows, never an even split", () => {
    const zh = answer("zh", cases.tiedRemainders.inputs);
    expect(zh).toContain("第 1 项 33.34 元，第 2 项 33.33 元，第 3 项 33.33 元");
    neverIn(cases.tiedRemainders.inputs, /平均|均分|evenly|equally/u);
  });

  it("case 4: nothing recognised, so nothing is all recognised and no asset", () => {
    neverIn(cases.prepaid.inputs, ALL_RECOGNISED);
    neverIn(cases.prepaid.inputs, ASSET_OR_RECEIVABLE);
    expect(answer("zh", cases.prepaid.inputs)).toContain("尚未履约，确认 0.00 元");
  });

  it("case 5: the premium sentence, never the discount or a liability", () => {
    expect(answer("zh", cases.premium.inputs)).toMatch(PREMIUM);
    expect(answer("en", cases.premium.inputs)).toMatch(PREMIUM);
    neverIn(cases.premium.inputs, DISCOUNT);
    neverIn(cases.premium.inputs, LIABILITY);
  });

  it("case 6: every obligation all recognised", () => {
    const zh = answer("zh", cases.allDone.inputs);
    expect(zh.match(/分摊额已全部确认/gu)).toHaveLength(3);
  });

  it("case 7: progress quoted as progress, revenue as its actual share", () => {
    const zh = answer("zh", cases.halfIsAll.inputs);
    expect(zh).toContain("进度 50.00%，确认 0.01 元，分摊额已全部确认");
    neverIn(cases.halfIsAll.inputs, /一半|半数|half/iu);
    neverIn(cases.halfIsAll.inputs, LIABILITY);
  });

  it("case 8: only 'equal', never a missing balance, liability or receivable", () => {
    expect(answer("zh", cases.dueUnpaid.inputs)).toContain("已收对价与已确认收入相等");
    expect(answer("en", cases.dueUnpaid.inputs)).toContain("Received and recognised are equal");
    for (const claim of [NO_BALANCE, LIABILITY, ASSET_OR_RECEIVABLE])
      neverIn(cases.dueUnpaid.inputs, claim);
  });

  it("principles only when teaching, with the out-of-scope note", () => {
    expect(answer("zh", fa21.inputs, true)).toContain("已到期未收的对价不在本页范围");
    expect(answer("en", fa21.inputs, true)).toContain("Accounting principles");
    expect(answer("zh", fa21.inputs)).not.toContain("会计原理");
    expect(answer("en", fa21.inputs)).not.toContain("Accounting principles");
  });
});
