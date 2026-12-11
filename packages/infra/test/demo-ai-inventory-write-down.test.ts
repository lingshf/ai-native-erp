import type { AiInterpretContext } from "@erp/core/application";
import { calculateInventoryWriteDown } from "@erp/core/application";
import { fa9Contrasts, fa9InventoryWriteDown as fa9 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInventoryWriteDown } from "../src/demo-ai-inventory-write-down.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// FAMA-22 (D979) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof fa9.inputs) =>
  demoInventoryWriteDown({ result: calculateInventoryWriteDown(inputs) });

describe("demoInventoryWriteDown", () => {
  it("quotes 7836.45, 2836.45 and 111063.55 in both languages", () => {
    for (const { text } of Object.values(answer(fa9.inputs)))
      for (const figure of ["7836.45", "2836.45", "111063.55"]) expect(text).toContain(figure);
    expect(answer(fa9.inputs).zh.text).toMatch(/^演示解读/u);
    expect(answer(fa9.inputs).zh.text).toContain("本期净计提 2836.45 元");
  });

  it("quotes 5000.00 as a reversal when every write-down reverses", () => {
    const { zh, en } = answer(fa9Contrasts.fullReversal.inputs);
    expect(zh.text).toContain("本期转回 5000.00 元");
    expect(en.text).toContain("5000.00 is a reversal");
    expect(answer(fa9Contrasts.noAdjustment.inputs).zh.text).toContain("本期无需调整");
    expect(answer(fa9Contrasts.noAdjustment.inputs).en.text).toContain("nothing is adjusted");
  });

  it("calls a zero net total an offset, not nothing adjusted, when items still move (AUDIT-03)", () => {
    const { zh, en } = answer(fa9Contrasts.netOffset.inputs);
    expect(zh.text).not.toContain("本期无需调整");
    expect(en.text).not.toContain("nothing is adjusted");
    expect(zh.text).toContain("各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。");
    expect(en.text).toContain("each item still needs its entry");
    expect(answer(fa9.inputs).zh.text).not.toContain("相互抵消");
  });

  it("adds the accounting principles only in teaching mode", () => {
    const context = (teaching: boolean): AiInterpretContext => ({
      scope: "inventoryWriteDown",
      teaching,
      language: "zh",
      inputs: fa9.inputs,
      result: calculateInventoryWriteDown(fa9.inputs),
    });
    const taught = demoInterpretAnswer(context(true));
    for (const phrase of ["会计原理", "成本与可变现净值孰低", "逐项计提", "在原计提金额内转回"])
      expect(taught).toContain(phrase);
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ items: [] });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("7836.45");
  });
});
