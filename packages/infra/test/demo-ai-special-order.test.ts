import type { AiInterpretContext } from "@erp/core/application";
import { calculateSpecialOrder } from "@erp/core/application";
import { ma9Contrasts, ma9SpecialOrder as ma9 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoSpecialOrder } from "../src/demo-ai-special-order.ts";
import { demoInterpretAnswer } from "../src/demo-ai-scripts.ts";

// FAMA-19 (D945) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma9.inputs) =>
  demoSpecialOrder({ result: calculateSpecialOrder(inputs) });

describe("demoSpecialOrder", () => {
  it("quotes -3000.00, 72000.00 and 221.43 and says reject, in both languages", () => {
    const { zh, en } = answer(ma9.inputs);
    for (const { text } of [zh, en])
      for (const figure of ["-3000.00", "72000.00", "221.43"]) expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("应拒绝这笔订单");
    expect(en.text).toContain("so reject the order");
    expect(zh.text).toContain("固定成本 600000.00 元在接受与不接受两栏相同");
  });

  it("says accept and quotes 45000.00 when the order fits the spare capacity", () => {
    const { zh, en } = answer(ma9Contrasts.noDisplacement.inputs);
    expect(zh.text).toContain("接受");
    expect(zh.text).toContain("45000.00");
    expect(zh.text).toContain("不挤占正常销售");
    expect(en.text).toContain("so accept the order");
  });

  it("says indifferent when the incremental profit is zero", () => {
    const { zh, en } = answer(ma9Contrasts.indifferent.inputs);
    expect(zh.text).toContain("接受与否利润相同");
    expect(en.text).toContain("gives the same profit");
  });

  it("adds the accounting principles only in teaching mode", () => {
    const context = (teaching: boolean): AiInterpretContext => ({
      scope: "specialOrder",
      teaching,
      language: "zh",
      inputs: ma9.inputs,
      result: calculateSpecialOrder(ma9.inputs),
    });
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(true))).toContain("无关成本");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...ma9.inputs, orderUnits: "0" });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("221.43");
  });

  // Review 6208820867: a 1/3 break-even price shows 0.33, yet 0.33 still loses 0.01.
  it.each([
    ["0.33", "reject", "-0.01"],
    ["0.34", "accept", "0.02"],
  ] as const)(
    "calls the rounded 0.33 approximate when the order price is %s",
    (price, decision, profit) => {
      const inputs = {
        capacityUnits: "3",
        regularUnits: "0",
        regularPrice: "0.00",
        unitVariableCost: "0.00",
        fixedCost: "0.00",
        orderUnits: "3",
        orderPrice: price,
        specificFixedCost: "1.00",
      };
      const result = calculateSpecialOrder(inputs);
      expect(result).toMatchObject({ decision, minimumPrice: "0.33", incremental: { profit } });
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain(
        "保本单价约为 0.33 元（四舍五入），报价须高于精确保本单价才不亏，不能把这个约数当作门槛",
      );
      expect(en.text).toContain(
        "the break-even price is about 0.33 (rounded); only a price above the exact break-even price avoids a loss",
      );
    },
  );
});
