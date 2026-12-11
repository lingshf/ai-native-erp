import type { AiInterpretContext } from "@erp/core/application";
import { calculateSpecialOrder } from "@erp/core/application";
import { ma9Contrasts, ma9SpecialOrder as ma9 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoSpecialOrder } from "../src/demo-ai-special-order.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { specialOrderZeroOpportunity } from "../../core/test/support/audit-08-inputs.ts";
import {
  specialOrderPriceBelow,
  specialOrderPriceBelowAccepted,
  specialOrderPriceEqual,
} from "../../core/test/support/audit-12-inputs.ts";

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

  // AUDIT-12 (D1161) MA9-6: the closing sentence follows the order price against variable cost.
  it("keeps the closing sentence when the price is above the unit variable cost", () => {
    const { zh, en } = answer(ma9.inputs);
    expect(zh.text.endsWith("订单单价高于单位变动成本并不足以说明应当接受。")).toBe(true);
    expect(en.text.endsWith("does not mean the order should be accepted.")).toBe(true);
  });

  it("says each unit adds no contribution when the price equals the unit variable cost", () => {
    const { zh, en } = answer(specialOrderPriceEqual);
    expect(
      zh.text.endsWith("每件订单的边际贡献为 0，增量利润只取决于专属固定成本与机会成本。"),
    ).toBe(true);
    expect(
      en.text.endsWith(
        "Price equals unit variable cost: zero contribution; only specific fixed and opportunity costs matter.",
      ),
    ).toBe(true);
    expect(zh.text).not.toContain("订单单价高于单位变动成本");
  });

  it("says each unit loses contribution below the unit variable cost, never to reject", () => {
    for (const inputs of [specialOrderPriceBelow, specialOrderPriceBelowAccepted]) {
      const { zh, en } = answer(inputs);
      const zhClosing =
        "订单单价低于单位变动成本，每件订单都减少边际贡献；只有被挤占的正常销售本身亏损（机会成本为负）时，接受才可能有利。";
      expect(zh.text.endsWith(zhClosing)).toBe(true);
      expect(
        en.text.endsWith(
          "Price below unit variable cost loses contribution; it can pay only at a negative opportunity cost.",
        ),
      ).toBe(true);
    }
    expect(answer(specialOrderPriceBelowAccepted).zh.text).not.toContain("应拒绝");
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

  // Reviews 6208820867 and 6208866916: 0.33 is only the rounded break-even price; below the exact
  // price loses, equal breaks even (0.00, indifferent), above makes a profit.
  it.each([
    ["1.00", "0.33", "reject", "-0.01"],
    ["1.00", "0.34", "accept", "0.02"],
    ["0.99", "0.33", "indifferent", "0.00"],
  ] as const)(
    "gives the three bands around the rounded 0.33 (specific cost %s, price %s)",
    (specificFixedCost, price, decision, profit) => {
      const inputs = {
        capacityUnits: "3",
        regularUnits: "0",
        regularPrice: "0.00",
        unitVariableCost: "0.00",
        fixedCost: "0.00",
        orderUnits: "3",
        orderPrice: price,
        specificFixedCost,
      };
      const result = calculateSpecialOrder(inputs);
      expect(result).toMatchObject({ decision, minimumPrice: "0.33", incremental: { profit } });
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain(
        "保本单价约为 0.33 元（四舍五入），这个约数不能当作门槛：报价低于精确保本单价则亏损，等于则保本，高于则盈利",
      );
      expect(en.text).toContain(
        "the break-even price is about 0.33 (rounded), and the rounded figure is not the threshold: a price below the exact break-even price makes a loss, a price equal to it breaks even, and a price above it makes a profit",
      );
    },
  );

  // AUDIT-02 (D1144): the capacity sentence follows `specialOrderClaims(...).withinCapacity`.
  it.each([
    ["the order fits the spare capacity", ma9Contrasts.noDisplacement.inputs, true],
    ["the order displaces regular sales", ma9.inputs, false],
  ] as const)("says no opportunity cost only when %s", (_, inputs, within) => {
    const { zh, en } = answer(inputs);
    expect(zh.text.includes("不挤占正常销售，没有机会成本")).toBe(within);
    expect(en.text.includes("there is no opportunity cost")).toBe(within);
    expect(zh.text.includes("挤占正常销售 600 件")).toBe(!within);
    expect(en.text.includes("displaces 600 regular units")).toBe(!within);
  });
});

// AUDIT-08 (D1158 ④): the opportunity cost by its sign, only the changed sentence.
describe("demoSpecialOrder opportunity cost (AUDIT-08)", () => {
  it("keeps 'decides the case' for a positive opportunity cost", () => {
    const { zh, en } = answer(ma9.inputs);
    expect(zh.text).toContain("是决定的关键");
    expect(en.text).toContain("decides the case");
  });

  it("says an opportunity cost of 0.00 does not affect the decision", () => {
    const { zh, en } = answer(specialOrderZeroOpportunity);
    expect(zh.text).toContain("边际贡献为 0，机会成本 0.00 元，不影响决定");
    expect(en.text).toContain("the opportunity cost is 0.00 and does not affect the decision");
    for (const text of [zh.text, en.text])
      expect(text).not.toMatch(/是决定的关键|decides the case/u);
  });

  it("says displacing loss-making sales reduces the loss", () => {
    const { zh, en } = answer(ma9Contrasts.negativeMargin.inputs);
    expect(zh.text).toContain("这些正常销售本身亏损，机会成本 -6000.00 元为负");
    expect(en.text).toContain("the opportunity cost of -6000.00 is negative");
    for (const text of [zh.text, en.text])
      expect(text).not.toMatch(/是决定的关键|decides the case/u);
  });
});
