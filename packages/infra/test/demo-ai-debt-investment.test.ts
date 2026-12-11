import type { AiInterpretContext } from "@erp/core/application";
import {
  fa15Contrasts as cases,
  fa15DebtInvestment as fa15,
  fa15Refusals as refusals,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoDebtInvestment } from "../src/demo-ai-debt-investment.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { debtInvestmentResult } from "./support/demo-answer-cases-debt-investment.ts";

// FAMA-33 (D1055) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof debtInvestmentResult>[0];
const answer = (inputs: Inputs) =>
  demoDebtInvestment({ inputs, result: debtInvestmentResult(inputs) });
const context = (
  teaching: boolean,
  language: "zh" | "en" = "zh",
  inputs: Inputs = fa15.inputs,
): AiInterpretContext => ({
  scope: "debtInvestment",
  teaching,
  language,
  inputs,
  result: debtInvestmentResult(inputs),
});
const SAMPLE_FIGURES = ["1000000.00", "9.9953", "545000.00"];

describe("demoDebtInvestment", () => {
  it("quotes 1000000.00, 9.9953 and 545000.00 in order, in both languages", () => {
    const { zh, en } = answer(fa15.inputs);
    for (const { text } of [zh, en]) {
      const at = SAMPLE_FIGURES.map((figure) => text.indexOf(figure));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(text).toContain("1250000.00");
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("交易费用计入投资成本");
    expect(zh.text).toContain(
      "入账金额低于面值（折价）。实际利率 9.9953 % 由入账金额与各期现金流（票面利息舍入到分）求得，票面利率为 4.72 %；各期利息收入与票面利息之差合计正好摊完利息调整。",
    );
    expect(zh.text).toContain("到期摊余成本为 1250000.00 元，等于面值");
    expect(en.text).toContain(
      "plus transaction costs 5000.00 = 1000000.00, all part of the investment's cost",
    );
    expect(en.text).toContain(
      "-250000.00 is the interest adjustment (a discount). The effective rate 9.9953 % fits the initial amount to the cent-rounded cash flows; coupon rate 4.72 %. Income less coupon amortises it in full.",
    );
  });

  // AUDIT-06 (D1154) FA15-2: the initial amount against face value; the two rates never compared.
  it("a premium: the initial amount is above face value (case 1)", () => {
    const { zh, en } = answer(cases.premium.inputs);
    expect(zh.text).toContain("入账金额高于面值（溢价）。实际利率 5.0742 % 由入账金额");
    expect(en.text).toMatch(
      /is the interest adjustment \(a premium\)\. The effective rate 5\.0742 %/u,
    );
  });

  it.each([
    ["at par", cases.atPar.inputs],
    [
      "at par, price below face value",
      { ...cases.atPar.inputs, price: "99000.00", transactionCosts: "1000.00" },
    ],
    [
      "at par, the coupon rounds up so the rates differ",
      {
        faceValue: "0.03",
        price: "0.03",
        transactionCosts: "0",
        couponRatePercent: "20.00",
        periods: "1",
      },
    ],
  ] as const)(
    "%s: says once there is no adjustment, never that the rates are equal",
    (_, inputs) => {
      const { zh, en } = answer(inputs);
      const zhNone = "入账金额等于面值，没有利息调整。实际利率 ";
      expect(zh.text.split("没有利息调整")).toHaveLength(2);
      expect(zh.text).toContain(zhNone);
      expect(zh.text).toContain(`票面利率为 ${inputs.couponRatePercent} %。第 1 期`);
      expect(en.text.split("no adjustment")).toHaveLength(2);
      expect(en.text).toContain("The initial amount equals face value: there is no adjustment.");
      for (const text of [zh.text, en.text])
        expect(text).not.toMatch(/等于票面利率|equals the coupon rate/u);
    },
  );

  it("a zero-coupon bond has no cash-collection entry and never says coupon received (case 3)", () => {
    expect(cases.zeroCoupon.expected.entries.map(({ step }) => step)).not.toContain("firstCoupon");
    const zh = demoInterpretAnswer(context(false, "zh", cases.zeroCoupon.inputs));
    expect(zh).toContain("没有收取利息的分录");
    expect(zh).not.toContain("收息");
    const en = demoInterpretAnswer(context(false, "en", cases.zeroCoupon.inputs));
    expect(en).toContain("there is no cash-collection entry");
    expect(en).not.toMatch(/coupon received/iu);
    // D990: the no-coupon clause replaces "coupon rate 0.00 %" in the English rate sentence.
    expect(en).toMatch(/fits the initial amount to the cent-rounded cash flows\. Income less/u);
    expect(en).not.toContain("coupon rate 0.00 %");
  });

  // AUDIT-06 (D1154) FA15-3: a positive rate whose coupon rounds to 0.00 is not a zero-coupon bond.
  it("a coupon that rounds to 0.00 is not called a zero-coupon bond (smallLong)", () => {
    const { zh, en } = answer(cases.smallLong.inputs);
    expect(zh.text).toContain(
      "票面利率 20.00 % 不为 0，但每期票面利息舍入到分为 0.00，所以没有收取利息的分录。",
    );
    expect(zh.text).not.toContain("零息债券");
    expect(en.text).toContain(
      "The coupon rate 20.00 % is not 0, but each coupon rounds to 0.00, so there is no cash-collection entry.",
    );
    expect(en.text).not.toContain("With no coupon");
  });

  it.each([
    ["belowZero", refusals.belowZero.inputs, "实际利率为负", "would be negative"],
    ["aboveLimit", refusals.aboveLimit.inputs, "实际利率超过每期 100%", "exceed 100 % a period"],
  ] as const)(
    "%s: explains why no rate exists, quoting no schedule figure",
    (_, inputs, zhWhy, enWhy) => {
      const zh = demoInterpretAnswer(context(false, "zh", inputs));
      expect(zh).toContain(zhWhy);
      expect(zh).toContain("120000.00");
      expect(zh).not.toContain("摊销");
      const en = demoInterpretAnswer(context(false, "en", inputs));
      expect(en).toContain(enWhy);
      expect(en).not.toMatch(/amortis/iu);
    },
  );

  it("adds the principles only in teaching mode", () => {
    const zh = demoInterpretAnswer(context(true));
    for (const term of [
      "摊余成本",
      "实际利率法",
      "教材常把实际利率取整",
      "最后一期要倒挤尾差",
      "每期余额取剩余现金流按该利率的现值舍入到分",
      "分类判断、减值、公允价值计量与记账不在本页",
    ])
      expect(zh).toContain(term);
    expect(demoInterpretAnswer(context(true, "en"))).toContain("Accounting principles");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
    expect(demoInterpretAnswer(context(false, "en"))).not.toContain("Accounting principles");
  });
});
