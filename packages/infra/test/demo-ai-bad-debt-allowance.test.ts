import type { AiInterpretContext } from "@erp/core/application";
import { calculateBadDebtAllowance } from "@erp/core/application";
import { fa7BadDebtAllowance as fa7, fa7Contrasts } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoBadDebtAllowance } from "../src/demo-ai-bad-debt-allowance.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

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
