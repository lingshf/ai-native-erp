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
    expect(zh.text).toContain("折价购入，实际利率 9.9953 % 高于票面利率 4.72 %");
    expect(zh.text).toContain("到期摊余成本为 1250000.00 元，等于面值");
    expect(en.text).toContain("transaction costs are part of the investment's cost");
    expect(en.text).toContain("Bought at a discount");
  });

  it("says a premium's income falls short of the coupon (case 1)", () => {
    const { zh, en } = answer(cases.premium.inputs);
    expect(zh.text).toContain("溢价购入，实际利率 5.0742 % 低于票面利率 6.00 %");
    expect(zh.text).toContain("每期利息收入低于票面利息");
    expect(en.text).toContain("each period's interest income falls short of the coupon");
  });

  it("a zero-coupon bond has no cash-collection entry and never says coupon received (case 3)", () => {
    expect(cases.zeroCoupon.expected.entries.map(({ step }) => step)).not.toContain("firstCoupon");
    const zh = demoInterpretAnswer(context(false, "zh", cases.zeroCoupon.inputs));
    expect(zh).toContain("没有收取利息的分录");
    expect(zh).not.toContain("收息");
    const en = demoInterpretAnswer(context(false, "en", cases.zeroCoupon.inputs));
    expect(en).toContain("there is no cash-collection entry");
    expect(en).not.toMatch(/coupon received/iu);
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
