import type { AiInterpretContext } from "@erp/core/application";
import { jobCostingFigures } from "@erp/core/contracts/job-costing";
import { ma15Contrasts, ma15JobCosting as ma15 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoJobCosting } from "../src/demo-ai-job-costing.ts";

// FAMA-29 (D1031) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof jobCostingFigures>[0];
const answer = (inputs: Inputs) => demoJobCosting({ result: jobCostingFigures(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "jobCosting",
  teaching,
  language,
  inputs: ma15.inputs,
  result: jobCostingFigures(ma15.inputs),
});
const ZERO_ZH = "实际制造费用与已分配数相等，销售成本不调整。";

describe("demoJobCosting", () => {
  it("quotes 30.0000, 61500.00, 2000.00 and 102000.00 in order, in both languages", () => {
    const { zh, en } = answer(ma15.inputs);
    for (const { text } of [zh, en]) {
      const at = ["30.0000", "61500.00", "2000.00", "102000.00"].map((f) => text.indexOf(f));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("实际制造费用 63500.00 元高于按预定率分配的数，少分配 2000.00 元");
    expect(zh.text).toContain("在产订单 J3 的成本 42000.00 元留在在产品，不进入本期销售成本");
    expect(en.text).toContain("2000.00 is under-applied");
    expect(en.text).toContain("In-process J3 keep 42000.00 in WIP");
  });

  it("says the over-applied amount reduces cost of goods sold (case 1)", () => {
    const { zh, en } = answer(ma15Contrasts.overApplied.inputs);
    expect(zh.text).toContain("多分配 -3500.00 元，冲减销售成本，调整后销售成本 96500.00 元");
    expect(en.text).toContain("reduces cost of goods sold, adjusted to 96500.00");
  });

  it("gives only the fixed zero text when actual equals applied, for any input", () => {
    for (const inputs of [ma15Contrasts.exactlyApplied.inputs, ma15Contrasts.exactRate.inputs]) {
      const { zh, en } = answer(inputs);
      expect(zh.text.endsWith(ZERO_ZH)).toBe(true);
      expect(zh.text).not.toContain("少分配");
      expect(zh.text).not.toContain("多分配");
      expect(en.text).toContain("Actual overhead equals the overhead applied");
    }
  });

  it("names no job in process when none is (case 4)", () => {
    const { zh } = answer(ma15Contrasts.exactRate.inputs);
    expect(zh.text).not.toContain("在产订单");
  });

  it("adds the principles only in teaching mode, contrasted with MA-8", () => {
    const zh = demoInterpretAnswer(context(true));
    for (const term of ["预定分配率", "分批成本单", "少分配", "多分配", "简化法", "按比例分摊"])
      expect(zh).toContain(term);
    expect(zh).toContain("MA-8 分步法");
    expect(demoInterpretAnswer(context(true, "en"))).toContain("MA-8 process costing");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });
});
