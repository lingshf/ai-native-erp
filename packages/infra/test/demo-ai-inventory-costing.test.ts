import type { AiInterpretContext } from "@erp/core/application";
import { calculateInventoryCosting } from "@erp/core/application";
import { fa8Contrasts, fa8InventoryCosting as fa8, fa8OverIssue } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInventoryCosting } from "../src/demo-ai-inventory-costing.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { constantPrice, noIssue } from "./support/audit-10-counterexamples.ts";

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
    expect(zh.text).toContain("本组结果中先进先出的发出成本最低");
    expect(en.text).toContain("first in, first out has the lowest cost of goods sold");
  });

  it("says the order reverses and quotes 37600.00 when prices fall", () => {
    const { zh, en } = answer(fa8Contrasts.fallingPrices.inputs);
    expect(zh.text).toContain("顺序反转");
    expect(zh.text).toContain("37600.00");
    expect(en.text).toContain("the order reverses");
    expect(en.text).toContain("37600.00");
  });

  // Review of #694: purchases rise (1.00 then 2.00) yet the dear opening unit goes first, so
  // first in, first out is the highest; the rank must not be read as a price trend.
  it("states the rank from the result and never infers a price trend", () => {
    const { zh, en } = answer({
      openingQuantity: "1",
      openingUnitCost: "100.00",
      movements: [
        { label: "1", kind: "purchase", quantity: "1", unitCost: "1.00" },
        { label: "2", kind: "purchase", quantity: "1", unitCost: "2.00" },
        { label: "3", kind: "issue", quantity: "1", unitCost: "" },
      ],
      salesRevenue: "0.00",
    });
    expect(zh.text).toContain("先进先出的发出成本 100.00 元最高");
    expect(zh.text).toContain("不能据此判断采购单价在涨还是在跌");
    for (const trend of ["在下跌", "在上涨"]) expect(zh.text).not.toContain(trend);
    expect(en.text).toContain("highest cost of goods sold (100.00)");
    for (const trend of ["are falling", "are rising"]) expect(en.text).not.toContain(trend);
  });

  it("names no rank when first in, first out ties another method's cost (AUDIT-03)", () => {
    // 10 at 10.00, buy 10 at 20.00, issue 5, buy 10 at 10.00, issue 10: FIFO = weighted 200.00.
    const { zh, en } = answer({
      ...fa8.inputs,
      openingQuantity: "10",
      openingUnitCost: "10.00",
      movements: [
        { label: "1", kind: "purchase", quantity: "10", unitCost: "20.00" },
        { label: "2", kind: "issue", quantity: "5", unitCost: "" },
        { label: "3", kind: "purchase", quantity: "10", unitCost: "10.00" },
        { label: "4", kind: "issue", quantity: "10", unitCost: "" },
      ],
    });
    expect(zh.text).toContain("既不是唯一最低也不是唯一最高");
    expect(zh.text).not.toMatch(/发出成本最低|元最高/u);
    expect(en.text).toContain("neither the only lowest nor the only highest");
  });

  // Review of #694: the shown average unit cost 0.01 (exact 0.005) times 1,000,000,000 units is
  // 10,000,000.00 against a cost of 5,000,000.00, far more than a few cents.
  it("says a shown unit cost times a quantity can differ by an amount that grows with it", () => {
    const { zh, en } = answer({
      openingQuantity: "1000000000",
      openingUnitCost: "0.00",
      movements: [
        { label: "1", kind: "purchase", quantity: "1000000000", unitCost: "0.01" },
        { label: "2", kind: "issue", quantity: "1000000000", unitCost: "" },
      ],
      salesRevenue: "0.00",
    });
    expect(zh.text).toContain("5000000.00");
    expect(zh.text).toContain("差额随数量变化");
    expect(zh.text).not.toContain("差几分");
    expect(en.text).toContain("varies with the quantity");
    expect(en.text).not.toContain("miss the cost by a few cents");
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

// AUDIT-05 (D1152, FA8-2): with all three costs equal there is no order to qualify.
describe("demoInventoryCosting, equal costs (AUDIT-05)", () => {
  const equalZh = "三种方法的发出成本相等，本组结果没有高低顺序。";
  const equalEn =
    "All three methods give the same cost of goods sold, so this result shows no order.";

  it("says the three costs are equal, without the order caveat, when nothing is ranked", () => {
    const { zh, en } = answer(constantPrice);
    expect(zh.text).toContain(equalZh);
    expect(en.text).toContain(equalEn);
    expect(zh.text).not.toContain("这个顺序只由本组结果得出");
  });

  it("keeps the order and its caveat when the methods are ranked", () => {
    const { zh, en } = answer(fa8.inputs);
    expect(zh.text).not.toContain(equalZh);
    expect(en.text).not.toContain(equalEn);
  });
});

// AUDIT-10 (D1159, FA8-1): with nothing issued the costs are equal because all three are 0.00.
describe("demoInventoryCosting, nothing issued (AUDIT-10)", () => {
  const noneZh = "本月没有发出，三种方法的发出成本都是 0.00 元，没有高低可比。";
  const noneEn =
    "Nothing is issued this month, so all three methods give a cost of goods sold of 0.00 and there is no order to compare.";

  it("says nothing is issued instead of only that the costs are equal", () => {
    const { zh, en } = answer(noIssue);
    expect(zh.text).toContain(noneZh);
    expect(en.text).toContain(noneEn);
    expect(zh.text).not.toContain("三种方法的发出成本相等");
  });

  it("keeps the other sentences when units are issued", () => {
    for (const inputs of [constantPrice, fa8.inputs]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).not.toContain(noneZh);
      expect(en.text).not.toContain(noneEn);
    }
  });
});
