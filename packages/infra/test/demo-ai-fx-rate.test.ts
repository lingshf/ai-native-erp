import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { fxRateContexts } from "./support/demo-answer-cases-fx-rate.ts";

// AI-28 (D1105 §4) AC4: each claim is chosen by the context's fields; every counter-example input
// leaves the claim's sentence out. Order: the quotation, the correction, then the previous day.
const { spot, closing, flat } = fxRateContexts;
const zh = (context: typeof spot) => demoInterpretAnswer({ ...context, language: "zh" });
const en = (context: typeof spot) => demoInterpretAnswer({ ...context, language: "en" });

function inOrder(text: string, parts: readonly string[]) {
  const at = parts.map((part) => {
    const index = text.indexOf(part);
    expect(index, part).toBeGreaterThanOrEqual(0);
    return index;
  });
  expect(at).toEqual([...at].sort((a, b) => a - b));
}

describe("demoFxRate", () => {
  it("quotes factor units, then the correction, then the previous day, zh and en", () => {
    inOrder(zh(spot), [
      "100 JPY 折合 5.00000000 CNY",
      "已被 v2 更正",
      "与上一生效日（2026年3月1日",
      "上升",
      "即期汇率：发票等按业务日期折算时使用",
      "折合示例：1,000 JPY 按本行汇率折合 50.00 CNY",
    ]);
    inOrder(en(spot), [
      "100 JPY are worth 5.00000000 CNY",
      "Version 2 corrected this row",
      "higher than on Mar 1, 2026",
      "A spot rate converts invoices",
      "1,000 JPY at this rate are 50.00 CNY",
    ]);
  });

  it("factor 100 at 5.00 is never one unit for five", () => {
    for (const text of [zh(spot), en(spot)]) {
      expect(text).not.toMatch(/\b1 JPY\b/u);
      expect(text).not.toMatch(/1 (外币|JPY) ?= ?5/u);
    }
  });

  it("an uncorrected row is the latest of its day, never the rate in use now", () => {
    expect(zh(spot)).not.toContain("最新版本");
    expect(zh(closing)).toContain("这是该生效日的最新版本");
    expect(en(closing)).toContain("the latest version of its day");
    expect(zh(closing)).not.toContain("该行已被");
    expect(en(closing)).not.toContain("corrected this row");
    for (const context of [spot, closing]) {
      expect(zh(context)).not.toContain("目前正在使用");
      expect(en(context)).not.toMatch(/currently in use|in use today/u);
    }
  });

  it("compares by trend only: flat per unit has no up or down; no previous, no comparison", () => {
    expect(zh(flat)).toContain("持平");
    expect(zh(flat)).not.toMatch(/上升|下降/u);
    expect(en(flat)).toContain("the same as on");
    expect(en(flat)).not.toMatch(/higher|lower/u);
    expect(zh(closing)).not.toMatch(/上一生效日|上升|下降|持平/u);
    expect(en(closing)).not.toMatch(/higher|lower|the same as/u);
  });

  it("names only the row type's use", () => {
    expect(zh(spot)).not.toContain("期末外币重估");
    expect(zh(closing)).toContain("期末汇率：期末外币重估时使用");
    expect(zh(closing)).not.toContain("按业务日期折算");
    expect(en(closing)).toContain("A closing rate revalues");
    expect(en(closing)).not.toContain("A spot rate");
  });

  it("quotes the example as sent and writes dates in words", () => {
    expect(zh(closing)).toContain("1,000 USD 按本行汇率折合 7100.00 CNY");
    for (const text of [zh(spot), en(spot), zh(closing), en(closing)])
      expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/u);
  });
});
