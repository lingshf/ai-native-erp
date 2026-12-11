import type { AiInterpretContext } from "@erp/core/application";
import { fa14Contrasts as cases, fa14LeaseLiability as fa14 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoLeaseLiability } from "../src/demo-ai-lease-liability.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { leaseLiabilityResult } from "./support/demo-answer-cases-lease-liability.ts";

// FAMA-32 (D1047) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof leaseLiabilityResult>[0];
const answer = (inputs: Inputs) =>
  demoLeaseLiability({ inputs, result: leaseLiabilityResult(inputs) });
const context = (
  teaching: boolean,
  language: "zh" | "en" = "zh",
  inputs: Inputs = fa14.inputs,
): AiInterpretContext => ({
  scope: "leaseLiability",
  teaching,
  language,
  inputs,
  result: leaseLiabilityResult(inputs),
});
const SAMPLE_FIGURES = ["432947.67", "442947.67", "67052.33"];

describe("demoLeaseLiability", () => {
  it("quotes 432947.67, 442947.67 and 67052.33 in order, in both languages", () => {
    const { zh, en } = answer(fa14.inputs);
    for (const { text } of [zh, en]) {
      const at = SAMPLE_FIGURES.map((figure) => text.indexOf(figure));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(text).toContain("21647.38");
      expect(text).toContain("4761.90");
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("尚未支付的 5 期付款按每期利率折回开始日的现值");
    expect(zh.text).toContain("初始直接费用 10000.00 元，为 442947.67 元");
    expect(zh.text).toContain("利息随之总体下降");
    expect(en.text).toContain("as the balance shrinks interest broadly falls");
  });

  // AUDIT-06 (D1154) FA14-3: no fall is claimed for one period or when interest does not fall.
  it.each([
    [
      "one period",
      cases.onePeriodInArrears.inputs,
      "只有 1 期，利息 4761.90 元；合计利息 4761.90 元。",
      "There is one period, with interest 4761.90; total interest is 4761.90.",
    ],
    [
      "interest 0.00 in both rows",
      {
        payment: "0.01",
        periods: "2",
        ratePercent: "1.00",
        timing: "end",
        initialDirectCosts: "0.00",
      },
      "第 1 期利息 0.00 元，最后一期 0.00 元；合计利息 0.00 元。",
      "Period 1 carries 0.00 of interest and the last period 0.00; total interest is 0.00.",
    ],
  ] as const)("%s: quotes the interest without a trend", (_, inputs, zhSaid, enSaid) => {
    const { zh, en } = answer(inputs);
    expect(zh.text).toContain(zhSaid);
    expect(zh.text).not.toMatch(/下降|随之/u);
    expect(en.text).toContain(enSaid);
    expect(en.text).not.toContain("falls");
  });

  it("says paying in advance discounts one period fewer (case 1)", () => {
    const { zh, en } = answer(cases.inAdvance.inputs);
    expect(zh.text).toContain("现值少折一期：只把尚未支付的 4 期付款折现，租赁负债为 354595.05 元");
    expect(zh.text).toContain("开始日已付 100000.00 元");
    expect(zh.text).toContain("为 464595.05 元");
    expect(en.text).toContain("the present value has one period fewer");
    expect(en.text).toContain("total interest is 45404.95.");
  });

  it("never promises interest falls every period: case 6 rises from 0.00 to 0.01 (periods 48→49)", () => {
    const { schedule } = cases.smallLong.expected;
    expect([schedule[47]?.interest, schedule[48]?.interest]).toEqual(["0.00", "0.01"]);
    const { zh, en } = answer(cases.smallLong.inputs);
    expect(zh.text).toContain("个别期可差一分");
    expect(zh.text).not.toContain("逐期");
    expect(en.text).toContain("rounding may lift a period by 0.01");
    expect(en.text).not.toMatch(/period by period/u);
    for (const language of ["zh", "en"] as const) {
      const principles = demoInterpretAnswer(context(true, language, cases.smallLong.inputs));
      expect(principles).not.toMatch(/逐期减少|period by period/u);
    }
  });

  it("explains a zero rate without any interest calculation (case 2)", () => {
    const { zh, en } = answer(cases.zeroRate.inputs);
    expect(zh.text).toContain("利率为 0 时不折现，租赁负债就等于尚未支付的付款合计。");
    expect(zh.text).toContain("500000.00");
    expect(zh.text).not.toContain("利息");
    expect(en.text).toContain("the lease liability equals the sum of the unpaid payments");
    expect(en.text).not.toMatch(/interest/iu);
  });

  it("never speaks of interest when nothing is unpaid (case 4)", () => {
    const inputs = cases.onePeriodInAdvance.inputs;
    for (const teaching of [true, false]) {
      const zh = demoInterpretAnswer(context(teaching, "zh", inputs));
      expect(zh).toContain("没有尚未支付的付款");
      expect(zh).toContain("没有租赁负债");
      expect(zh).toContain("110000.00");
      expect(zh).not.toContain("利息");
      const en = demoInterpretAnswer(context(teaching, "en", inputs));
      expect(en).toContain("nothing is unpaid");
      expect(en).not.toMatch(/interest/iu);
    }
  });

  it("adds the principles only in teaching mode", () => {
    const zh = demoInterpretAnswer(context(true));
    for (const term of [
      "租赁上表",
      "现值与实际利率法",
      "每期余额按剩余付款的现值舍入、利息由余额变动推出",
      "短期 / 低价值豁免与折旧不在本页",
    ])
      expect(zh).toContain(term);
    expect(demoInterpretAnswer(context(true, "en"))).toContain("Accounting principles");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
    expect(demoInterpretAnswer(context(false, "en"))).not.toContain("Accounting principles");
  });
});
