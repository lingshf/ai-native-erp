import type { AiInterpretContext } from "@erp/core/application";
import { interpretInstruction } from "@erp/core/application";
import {
  fa19BondPayable as fa19,
  fa19Contrasts as cases,
  fa19Limits,
  fa19Refusals,
  fa19Smallest,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { bondPayableResult } from "./support/demo-answer-cases-bond-payable.ts";

// FAMA-37 (D1077) AC 5: the demo answer quotes the context's own figures in both languages and
// draws no conclusion about schedule rows the excerpt does not carry.
type Inputs = Parameters<typeof bondPayableResult>[0];
const answer = (language: "zh" | "en", inputs: Inputs = fa19.inputs, teaching = false) =>
  demoInterpretAnswer({
    scope: "bondPayable",
    teaching,
    language,
    inputs,
    result: bondPayableResult(inputs),
  } satisfies AiInterpretContext);
const SAMPLE_FIGURES = ["87011.57", "12988.43", "4350.58", "91830.26", "8169.74", "94818.69"];
const UNIVERSAL = /每期|各期都|every period|each period/iu;

describe("demoBondPayable", () => {
  it("quotes the six sample figures: split, effective interest and conversion", () => {
    for (const text of [answer("zh"), answer("en")])
      for (const figure of SAMPLE_FIGURES) expect(text).toContain(figure);
    const zh = answer("zh");
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("按市场利率 5.0000% 折现");
    expect(zh).toContain("得到权益成分 12988.43 元");
    expect(zh).toContain("利息费用按期初摊余成本 × 市场利率，不是票面利率");
    expect(zh).toContain("票面利息 2000.00 元");
    expect(zh).toContain("贷记剩余利息调整 8169.74 元");
    expect(zh).toContain("资本公积—股本溢价");
    expect(answer("en")).toContain("not the coupon rate");
  });

  it("case 4: the adjustment is a credit and the remaining 2723.25 is debited at conversion", () => {
    const zh = answer("zh", cases.premium.inputs);
    expect(zh).toContain("负债成分高于面值，初始利息调整 4329.48 元在贷方");
    expect(zh).toContain("借记剩余利息调整 2723.25 元");
    expect(answer("en", cases.premium.inputs)).toContain(
      "the remaining interest adjustment 2723.25 is debited",
    );
  });

  // FA-19-FIX (D1148): at the market coupon there never was an adjustment, so saying it was
  // amortised would be false; the zero balance is stated neutrally in both languages.
  it("coupon at market: no adjustment remains at conversion, without claiming it was amortised", () => {
    const { inputs } = cases.couponAtMarket;
    for (const teaching of [false, true]) {
      const zh = answer("zh", inputs, teaching);
      expect(zh).toContain("转股时无剩余利息调整");
      expect(zh).not.toMatch(/摊完/u);
      const en = answer("en", inputs, teaching);
      expect(en).toContain("no interest adjustment remains at conversion");
      expect(en).not.toMatch(/fully amorti[sz]ed/u);
    }
  });

  it("main sample: the remaining 8169.74 is still credited at conversion", () => {
    expect(answer("zh")).toContain("转股时贷记剩余利息调整 8169.74 元");
    expect(answer("en")).toContain("the remaining interest adjustment 8169.74 is credited");
  });

  // AUDIT-06 (D1154) FA19-3: period 1 amortises an adjustment only when there is one at issue.
  it("coupon at market: period 1 has no adjustment to amortise", () => {
    const { inputs } = cases.couponAtMarket;
    const zh = answer("zh", inputs);
    expect(zh).toMatch(/票面利息 \S+ 元；没有利息调整，不需摊销。/u);
    expect(zh).not.toContain("摊销利息调整");
    const en = answer("en", inputs);
    expect(en).toMatch(/coupon \S+; there is no interest adjustment to amortise\./u);
    expect(en).not.toContain("amortises the adjustment");
  });

  it.each([
    ["sample (debit)", fa19.inputs],
    ["premium (credit)", cases.premium.inputs],
  ] as const)("%s: period 1's difference still amortises the adjustment", (_, inputs) => {
    expect(answer("zh", inputs)).toMatch(/，差额 \S+ 元摊销利息调整。/u);
    expect(answer("en", inputs)).toMatch(/the \S+ difference amortises the adjustment/u);
  });

  it("case 5: no equity component, an ordinary bond mirroring FA-15", () => {
    const { inputs } = fa19Refusals.noEquity;
    expect(answer("zh", inputs)).toContain(
      "没有权益成分：这相当于不附转换权的普通债券，与 FA-15 互为镜像",
    );
    expect(answer("en", inputs)).toContain("the mirror of FA-15");
  });

  it("case 10: the split fails; check the rates, periods and proceeds, no ordinary bond", () => {
    const { inputs } = fa19Refusals.splitFails;
    const zh = answer("zh", inputs, true);
    expect(zh).toContain("拆分不成立");
    expect(zh).toContain(
      "请检查市场利率（是否为不附转换权的类似债券的利率）、票面利率、期数与发行价款",
    );
    expect(zh).not.toContain("普通债券");
    expect(zh).not.toContain("FA-15");
    const en = answer("en", inputs, true);
    expect(en).toContain("the split fails");
    expect(en).not.toMatch(/ordinary bond|FA-15/u);
  });

  it("case 6: share capital above the carrying amount plus equity", () => {
    const { inputs } = fa19Refusals.shareCapitalExceeds;
    expect(answer("zh", inputs)).toContain("资本公积会为负，本页不计算转股");
    expect(answer("en", inputs)).toContain("capital reserve would be negative");
  });

  it("case 12: period 1 has no interest entry, with no claim about every period", () => {
    const zh = answer("zh", fa19Smallest.inputs);
    expect(zh).toContain("第 1 期利息费用与票面利息都为 0，所以没有利息分录");
    expect(zh).not.toMatch(UNIVERSAL);
    expect(answer("en", fa19Smallest.inputs)).toContain("so there is no interest entry");
  });

  it("cases 8 and 9 quote the result only and claim nothing for every period", () => {
    for (const { inputs } of [fa19Limits.cents, fa19Limits.widest])
      for (const language of ["zh", "en"] as const)
        for (const teaching of [true, false])
          expect(answer(language, inputs, teaching)).not.toMatch(UNIVERSAL);
    expect(answer("zh", fa19Limits.cents.inputs)).toContain("至转股的利息费用合计 0.92 元");
    expect(answer("zh", fa19Limits.widest.inputs)).toContain("权益成分 999982252.98 元");
  });

  it("case 8: period 1's 0.01 is rounded closing − opening + coupon, not 0.08 × 20 %", () => {
    const { inputs } = fa19Limits.cents;
    const zh = answer("zh", inputs);
    expect(zh).toContain("第 1 期利息费用 0.01 元");
    expect(zh).toContain("利息费用 = 舍入后的期末 − 期初 + 票面利息，不用显示的期初直接乘市场利率");
    const en = answer("en", inputs);
    expect(en).toContain("period 1 expense 0.01");
    expect(en).toContain(
      "Expense = rounded closing − opening + coupon at the market rate, not the coupon rate, and not the shown opening × rate",
    );
    for (const text of [zh, en]) expect(text).not.toContain("0.016");
    expect(interpretInstruction(false, "bondPayable")).toContain(
      "rounded `closing` minus `opening` plus `coupon`; never derive it as the shown `opening` times the rate",
    );
  });

  it("adds the principles only in teaching mode; the FA-15 mirror not for a failed split", () => {
    const zh = answer("zh", fa19.inputs, true);
    expect(zh).toContain("不附转换权的普通应付债券就是权益成分为 0 的情形，与 FA-15 互为镜像");
    expect(zh).toContain("利息费用按实际利率而不是票面利率");
    expect(answer("en", fa19.inputs, true)).toContain("Accounting principles");
    expect(answer("zh", fa19Refusals.noEquity.inputs, true)).toContain("会计原理：不附转换权");
    expect(answer("zh")).not.toContain("会计原理");
    expect(answer("en")).not.toContain("Accounting principles");
  });
});
