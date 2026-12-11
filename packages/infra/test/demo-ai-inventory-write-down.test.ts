import type { AiInterpretContext } from "@erp/core/application";
import { calculateInventoryWriteDown } from "@erp/core/application";
import { fa9Contrasts, fa9InventoryWriteDown as fa9 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInventoryWriteDown } from "../src/demo-ai-inventory-write-down.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { noImpairment, zeroCostNegativeNrv } from "./support/audit-10-counterexamples.ts";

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

// AUDIT-05 (D1152, FA9-1): "only" just when the totals show less than the items require.
describe("demoInventoryWriteDown, totals against items (AUDIT-05)", () => {
  const item = (cost: string, sellingPrice: string, sellingCosts = "0.00") => ({
    label: "样品",
    cost,
    sellingPrice,
    costToComplete: "0.00",
    sellingCosts,
    existingAllowance: "0.00",
  });

  it("says only for less (the sample)", () => {
    const { zh, en } = answer(fa9.inputs);
    expect(zh.text).toContain("按总额比较差额只有");
    expect(en.text).toContain("a shortfall of only");
  });

  it("says the same shortfall for equal, without only", () => {
    const cases = {
      single: { items: [item("1000.00", "800.00")] },
      allWrittenDown: { items: [item("1000.00", "800.00"), item("500.00", "450.00")] },
      noShortfall: { items: [item("1000.00", "1200.00")] },
    };
    for (const [name, inputs] of Object.entries(cases)) {
      const { zh, en } = answer(inputs);
      expect(zh.text, name).toContain("与逐项比较的应有准备相同");
      expect(en.text, name).toContain("as the items");
      expect(zh.text, name).not.toContain("只有");
      expect(en.text, name).not.toContain("only");
    }
  });

  it("says more than the items require for greater, without only", () => {
    const { zh, en } = answer({ items: [item("5000.00", "0.00", "200.00")] });
    expect(zh.text).toContain("按总额比较差额 5200.00 元，大于逐项应有准备 5000.00 元");
    expect(en.text).toContain("the totals show 5200.00, more than the 5000.00 the items require");
    expect(zh.text).not.toContain("只有");
  });
});

// AUDIT-10 (D1159, FA9-2): no allowance required or held is not "the two are equal".
describe("demoInventoryWriteDown, no write-down (AUDIT-10)", () => {
  const noneZh = "没有应计提的存货跌价准备，也没有已有准备，本期无需调整。";
  const noneEn =
    "No inventory write-down allowance is required and none is held, so nothing is adjusted.";
  const equalZh = "应有准备与已有准备相等，本期无需调整。";

  it("says no allowance is required or held, without comparing value with cost", () => {
    for (const [name, inputs] of Object.entries({ noImpairment, zeroCostNegativeNrv })) {
      const { zh, en } = answer(inputs);
      expect(zh.text, name).toContain(noneZh);
      expect(en.text, name).toContain(noneEn);
      expect(zh.text, name).not.toContain(equalZh);
    }
    for (const said of ["可变现净值", "不低于成本", "net realizable value"])
      expect(`${noneZh}${noneEn}`).not.toContain(said);
  });

  it("keeps the equal sentence when the allowance held is exactly enough", () => {
    const { zh, en } = answer(fa9Contrasts.noAdjustment.inputs);
    expect(zh.text).toContain(equalZh);
    expect(zh.text).not.toContain(noneZh);
    expect(en.text).not.toContain(noneEn);
  });
});
