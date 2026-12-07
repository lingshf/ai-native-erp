import { calculateProcessCosting } from "@erp/core/application";
import type { AiInterpretContext } from "@erp/core/application";
import {
  ma8NoUnitsCompleted as none,
  ma8OpeningNotCompleted as notCompleted,
  ma8ProcessCosting as ma8,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoProcessCosting } from "../src/demo-ai-process-costing.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// FAMA-17 (D937) AC5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma8.inputs) =>
  demoProcessCosting({ result: calculateProcessCosting(inputs) });

describe("demoProcessCosting", () => {
  it("quotes 49.00, 48.53, 10380.00 and 10800.00 in both languages", () => {
    for (const { text } of Object.values(answer(ma8.inputs)))
      for (const figure of ["49.00", "48.53", "10380.00", "10800.00", "51.00"])
        expect(text).toContain(figure);
    expect(answer(ma8.inputs).zh.text).toMatch(/^演示解读/u);
    expect(answer(ma8.inputs).zh.text).toContain("口径不同");
  });

  it("quotes no cost per unit completed when nothing was completed", () => {
    const { zh, en } = answer(none.inputs);
    expect(zh.text).toContain("本月无完工产品");
    expect(zh.text).toContain("1500.00");
    expect(en.text).toContain("1500.00");
    for (const text of [zh.text, en.text]) expect(text).not.toContain("200.00");
  });

  it("says FIFO does not apply when fewer units were completed than were open", () => {
    const { zh, en } = answer(notCompleted.inputs);
    expect(zh.text).toContain("先进先出法本月不适用");
    expect(en.text).toContain("FIFO does not apply");
  });

  it("adds the accounting principles only in teaching mode", () => {
    const context = (teaching: boolean): AiInterpretContext => ({
      scope: "processCosting",
      teaching,
      language: "zh",
      inputs: ma8.inputs,
      result: calculateProcessCosting(ma8.inputs),
    });
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(true))).toContain("混合平均");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...ma8.inputs, unitsCompleted: "1201" });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("49.00");
  });
});
