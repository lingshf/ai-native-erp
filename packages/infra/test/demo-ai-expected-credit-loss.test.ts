import type { AiInterpretContext } from "@erp/core/application";
import {
  fa18Contrasts as cases,
  fa18ExpectedCreditLoss as fa18,
  fa18Limits,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { expectedCreditLossResult } from "./support/demo-answer-cases-expected-credit-loss.ts";

// FAMA-36 (D1070) AC 5: the demo answer quotes the context's own figures in both languages; the
// allowance sentence takes its three amounts from the excerpt row and the opening from the inputs.
type Inputs = Parameters<typeof expectedCreditLossResult>[0];
const answer = (language: "zh" | "en", inputs: Inputs = fa18.inputs, teaching = false) =>
  demoInterpretAnswer({
    scope: "expectedCreditLoss",
    teaching,
    language,
    inputs,
    result: expectedCreditLossResult(inputs),
  } satisfies AiInterpretContext);
const SAMPLE_FIGURES = ["8000.00", "935548.91", "93511.09", "19990.65", "10009.35", "230000.00"];
/** Case 4 with the second expected loss raised by the unwinding: impairment 0.00 (AUDIT-04 FA18-3). */
const impairmentExactlyZero: Inputs = {
  ...cases.twoStageThree.inputs,
  assessments: [
    { stage: "3", expectedLoss: "300000.00" },
    { stage: "3", expectedLoss: "329985.95" },
  ],
};

describe("demoExpectedCreditLoss", () => {
  it("quotes the six sample amounts and the allowance from 200000.00 to 230000.00", () => {
    for (const text of [answer("zh"), answer("en")]) {
      for (const figure of SAMPLE_FIGURES) expect(text).toContain(figure);
      expect(text).toContain("200000.00 + 19990.65 + 10009.35 = 230000.00");
    }
    expect(answer("zh")).toContain("阶段 1 计提 12 个月的预期信用损失，阶段 2、3 计提整个存续期");
    expect(answer("zh")).toContain("第 3 期末判定为阶段 3，第 4 期才按摊余成本 935548.91 元计息");
    expect(answer("zh")).toMatch(/^演示解读/u);
  });

  it("case 1: period 4 still earns interest on amortised cost and 159990.65 is reversed", () => {
    const zh = answer("zh", cases.backToStageTwo.inputs);
    expect(zh).toContain("第 4 期仍按摊余成本 935548.91 元计息");
    expect(zh).toContain("下一期才恢复按账面余额计息");
    expect(zh).toContain("本期只转回 159990.65 元");
    const en = answer("en", cases.backToStageTwo.inputs);
    expect(en).toContain("still earns interest on amortised cost 935548.91");
    expect(en).toContain("reverses only 159990.65");
  });

  it("case 4: unchanged expected losses still reverse 29985.95", () => {
    expect(answer("zh", cases.twoStageThree.inputs)).toContain(
      "预期信用损失不变也有转回 29985.95 元，它抵消计入准备的差额",
    );
    expect(answer("en", cases.twoStageThree.inputs)).toContain("yet 29985.95 is reversed");
    expect(answer("zh")).not.toContain("预期信用损失不变");
  });

  // AUDIT-11 (D1160) FA18-4: "unchanged" compares exact cents, whatever the spelling.
  it("case 4 with the opening spelled 300000: still unchanged, still reverses 29985.95", () => {
    const [first, second] = cases.twoStageThree.inputs.assessments;
    const spelled: Inputs = {
      ...cases.twoStageThree.inputs,
      assessments: [{ ...first, expectedLoss: "300000" }, second],
    } as Inputs;
    expect(expectedCreditLossResult(spelled).excerpt[1]?.expectedLoss).toBe("300000.00");
    expect(answer("zh", spelled)).toContain("预期信用损失不变也有转回 29985.95 元");
    expect(answer("en", spelled)).toContain(
      "Expected losses are unchanged, yet 29985.95 is reversed",
    );
  });

  it("no unchanged sentence when the expected loss moves or there is no allowance to unwind", () => {
    const noLosses: Inputs = {
      ...cases.twoStageThree.inputs,
      assessments: [
        { stage: "3", expectedLoss: "0.00" },
        { stage: "3", expectedLoss: "0.00" },
      ],
    } as Inputs;
    for (const inputs of [fa18.inputs, noLosses]) {
      expect(answer("zh", inputs)).not.toContain("预期信用损失不变");
      expect(answer("en", inputs)).not.toContain("Expected losses are unchanged");
    }
  });

  // AUDIT-06 (D1154) FA18-3: an impairment of 0.00 is neither a charge nor a reversal.
  it("impairmentExactlyZero: the unwinding alone covers the increase", () => {
    const zh = answer("zh", impairmentExactlyZero);
    expect(zh).toContain(
      "少确认的 29985.95 元计入损失准备，正好补足预期信用损失的增加，本期不计提也不转回，准备 300000.00 + 29985.95 = 329985.95 元。",
    );
    expect(zh).not.toContain("只计提");
    const en = answer("en", impairmentExactlyZero);
    expect(en).toContain(
      "The 29985.95 not recognised goes to the allowance and exactly covers the increase, so this period neither charges nor reverses: 300000.00 + 29985.95 = 329985.95.",
    );
    expect(en).not.toContain("charges only");
  });

  it("case 3 and the widest set quote no amortised-cost row; the widest adds the reassessment", () => {
    for (const inputs of [cases.oneStageThree.inputs, fa18Limits.widest.inputs])
      expect(answer("zh", inputs)).not.toContain("按摊余成本");
    const zh = answer("zh", fa18Limits.widest.inputs);
    expect(zh).toContain("合计：利息收入 200000000.00 元，信用减值损失 -10600000000.01 元");
    expect(zh).toContain("实际收到利息时，应重新评估预期信用损失");
    expect(zh).not.toContain("200000000.00 −");
    expect(zh).not.toContain("第 1 期末");
    const en = answer("en", fa18Limits.widest.inputs);
    expect(en).toContain("should be reassessed");
    expect(en).not.toContain("period 1");
  });

  it("long sets claim no per-period reversal: the note follows from the negative total only", () => {
    const bond = (faceValue: string, price: string, couponRatePercent: string) => ({
      faceValue,
      couponRatePercent,
      periods: "14",
      price,
      transactionCosts: "0",
    });
    // Only period 2 reverses; and 0.01 at stage 3 throughout reverses only in periods 5 and 8.
    const singleReversal = {
      ...bond("100.00", "100.00", "5.00"),
      assessments: [
        { stage: "3", expectedLoss: "100.00" },
        ...Array.from({ length: 12 }, () => ({ stage: "1", expectedLoss: "0" })),
      ],
    };
    const roundedAway = {
      ...bond("1.00", "0.80", "2.50"),
      assessments: Array.from({ length: 13 }, () => ({ stage: "3", expectedLoss: "0.01" })),
    };
    for (const inputs of [singleReversal, roundedAway]) {
      const zh = answer("zh", inputs);
      expect(zh).toMatch(/信用减值损失 -\d/u);
      expect(zh).toContain("其中一部分又作了转回");
      expect(zh).not.toContain("逐期");
      expect(answer("en", inputs)).not.toMatch(/recur|each period/u);
    }
  });

  it("no effective rate: the reason alone, no amount", () => {
    const zh = answer("zh", fa18Limits.noRate.inputs);
    expect(zh).toContain("实际利率超出上限，本页不计算减值");
    expect(zh).not.toMatch(/\d\.\d\d/u);
    expect(answer("en", fa18Limits.noRate.inputs)).toContain("above the limit");
  });

  it("adds the principles only in teaching mode", () => {
    const zh = answer("zh", fa18.inputs, true);
    for (const term of [
      "给定相同的损失准备变动，计息基础的切换只改变利息收入与信用减值损失的划分，不改变当期损益",
      "E₀ = 0 是样例简化，初始确认时就应确认 12 个月的预期信用损失",
      "购入或源生的已发生信用减值的资产不在本页",
    ])
      expect(zh).toContain(term);
    expect(answer("en", fa18.inputs, true)).toContain("Accounting principles");
    expect(answer("zh")).not.toContain("会计原理");
    expect(answer("en")).not.toContain("Accounting principles");
  });
});
