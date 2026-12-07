import type { AiInterpretContext } from "@erp/core/application";
import { calculateInventoryCosting } from "@erp/core/application";
import { fa8Contrasts, fa8InventoryCosting as fa8, fa8OverIssue } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInventoryCosting } from "../src/demo-ai-inventory-costing.ts";
import { demoInterpretAnswer } from "../src/demo-ai-scripts.ts";

// FAMA-20 (D958) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof fa8.inputs) =>
  demoInventoryCosting({ result: calculateInventoryCosting(inputs) });

describe("demoInventoryCosting", () => {
  it("quotes each method's cost of goods sold and 52000.00, in both languages", () => {
    const { zh, en } = answer(fa8.inputs);
    for (const { text } of [zh, en])
      for (const figure of ["39350.00", "39795.92", "39500.69", "52000.00", "13150.00"])
        expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("先进先出先发出较早、较便宜的批次，发出成本最低");
    expect(en.text).toContain("its cost of goods sold is the lowest");
  });

  it("says the order reverses and quotes 37600.00 when prices fall", () => {
    const { zh, en } = answer(fa8Contrasts.fallingPrices.inputs);
    expect(zh.text).toContain("顺序反转");
    expect(zh.text).toContain("37600.00");
    expect(en.text).toContain("the order reverses");
    expect(en.text).toContain("37600.00");
  });

  it("adds the accounting principles only in teaching mode", () => {
    const context = (teaching: boolean, language: "zh" | "en"): AiInterpretContext => ({
      scope: "inventoryCosting",
      teaching,
      language,
      inputs: fa8.inputs,
      result: calculateInventoryCosting(fa8.inputs),
    });
    const teachingZh = demoInterpretAnswer(context(true, "zh"));
    for (const point of ["会计原理", "不得随意变更", "不允许后进先出", "期末存货倒挤"])
      expect(teachingZh).toContain(point);
    expect(demoInterpretAnswer(context(true, "en"))).toContain("Neither PRC standards nor IFRS");
    expect(demoInterpretAnswer(context(false, "zh"))).not.toContain("会计原理");
    expect(demoInterpretAnswer(context(false, "en"))).not.toContain("Accounting principles");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer(fa8OverIssue);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("52000.00");
  });
});
