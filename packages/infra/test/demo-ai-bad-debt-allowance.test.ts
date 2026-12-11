import type { AiInterpretContext } from "@erp/core/application";
import { calculateBadDebtAllowance } from "@erp/core/application";
import { fa7BadDebtAllowance as fa7, fa7Contrasts } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoBadDebtAllowance } from "../src/demo-ai-bad-debt-allowance.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { singleBucket } from "./support/audit-10-counterexamples.ts";

// FAMA-18 (D944) AC: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof fa7.inputs) =>
  demoBadDebtAllowance({ result: calculateBadDebtAllowance(inputs) });

describe("demoBadDebtAllowance", () => {
  it("quotes 10205.78, 6800.00, 3405.78 and 271371.87 in both languages", () => {
    for (const { text } of Object.values(answer(fa7.inputs)))
      for (const figure of ["10205.78", "6800.00", "3405.78", "271371.87"])
        expect(text).toContain(figure);
    expect(answer(fa7.inputs).zh.text).toMatch(/^演示解读/u);
    expect(answer(fa7.inputs).zh.text).toContain("本期计提 3405.78 元");
  });

  it("says reversal and no adjustment in words", () => {
    expect(answer(fa7Contrasts.reversal.inputs).zh.text).toContain("本期转回 1794.22 元");
    expect(answer(fa7Contrasts.reversal.inputs).en.text).toContain("1794.22 is reversed");
    expect(answer(fa7Contrasts.none.inputs).zh.text).toContain("本期无需调整");
    expect(answer(fa7Contrasts.debitBalance.inputs).zh.text).toContain("本期计提 10705.78 元");
  });

  it("adds the accounting principles only in teaching mode", () => {
    const context = (teaching: boolean): AiInterpretContext => ({
      scope: "badDebtAllowance",
      teaching,
      language: "zh",
      inputs: fa7.inputs,
      result: calculateBadDebtAllowance(fa7.inputs),
    });
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(true))).toContain("信用减值损失");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...fa7.inputs, buckets: [] });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("10205.78");
  });
});

// AUDIT-05 (D1152, FA7-1): the required balance is the balance to hold, never compared with the
// adjustment, whose amount is unsigned and may equal it.
describe("demoBadDebtAllowance, required balance and adjustment (AUDIT-05)", () => {
  const held = "是期末应保留的余额；本期把调整前余额调整到这个余额：";
  const heldEn =
    "the balance to hold at the end; this period brings the balance before adjustment to it";
  const cases = {
    sample: fa7.inputs,
    existingZero: { ...fa7.inputs, existingAllowance: "0.00" },
    noReceivables: fa7Contrasts.noReceivables.inputs,
    reversalEqualToRequired: {
      buckets: [{ label: "未逾期", balance: "1000.00", rate: "10.00" }],
      existingAllowance: "200.00",
    },
  };

  it("names the required balance the same way whatever the adjustment", () => {
    for (const [name, inputs] of Object.entries(cases)) {
      const { zh, en } = answer(inputs);
      expect(zh.text, name).toContain(held);
      expect(en.text, name).toContain(heldEn);
      expect(zh.text, name).not.toContain("不是同一个数");
      expect(en.text, name).not.toContain("not this period's charge");
    }
  });

  it("keeps the direction and amount the result gives", () => {
    expect(answer(cases.existingZero).zh.text).toContain("坏账准备应有余额 10205.78 元");
    expect(answer(cases.existingZero).zh.text).toContain("本期计提 10205.78 元");
    expect(answer(cases.reversalEqualToRequired).zh.text).toContain("坏账准备应有余额 100.00 元");
    expect(answer(cases.reversalEqualToRequired).zh.text).toContain("本期转回 100.00 元");
    expect(answer(cases.reversalEqualToRequired).en.text).toContain("100.00 is reversed");
  });
});

// AUDIT-10 (D1159): FA7-2 says why no receivables need no adjustment; FA7-4 marks a single
// ageing bucket as having no rates to compare. Only the changed sentence is asserted.
describe("demoBadDebtAllowance, no receivables and a single bucket (AUDIT-10)", () => {
  const noReceivablesZh = "没有应收款项，应有余额与调整前余额都是 0.00 元，本期无需调整。";
  const noReceivablesEn =
    "There are no receivables, so the required balance and the balance before adjustment are both 0.00 and nothing is adjusted.";
  const singleZh =
    "本例只有一个账龄档，没有不同账龄的比率可比较；一般而言，账龄越长，估计损失率通常越高。";
  const singleEn =
    "This example has a single ageing bucket, so there are no rates to compare across ages; in general, older receivables usually carry a higher expected loss rate.";

  it("says there are no receivables when none is adjusted for that reason", () => {
    const { zh, en } = answer(fa7Contrasts.noReceivables.inputs);
    expect(zh.text).toContain(noReceivablesZh);
    expect(en.text).toContain(noReceivablesEn);
    expect(zh.text).not.toContain("应有余额与调整前余额相等");
  });

  it("keeps the equal-balances sentence when there are receivables", () => {
    const { zh, en } = answer(fa7Contrasts.none.inputs);
    expect(zh.text).toContain("应有余额与调整前余额相等，本期无需调整。");
    expect(en.text).toContain("The required balance equals the balance before adjustment");
    expect(zh.text).not.toContain(noReceivablesZh);
  });

  it("says a single bucket has no rates to compare", () => {
    const { zh, en } = answer(singleBucket);
    expect(zh.text).toContain(singleZh);
    expect(en.text).toContain(singleEn);
  });

  it("keeps the plain ageing rule for several buckets and an invalid result", () => {
    for (const inputs of [fa7.inputs, { ...fa7.inputs, buckets: [] }]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).toMatch(/。账龄越长，估计损失率通常越高。$/u);
      expect(en.text).toMatch(/Older receivables usually carry a higher expected loss rate\.$/u);
      expect(zh.text).not.toContain("本例只有一个账龄档");
    }
  });
});
