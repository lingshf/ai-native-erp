import { describe, expect, it } from "vitest";
import { demoInventoryItem } from "../src/demo-ai-inventory-item.ts";
import { inventoryAnswerCases } from "./support/demo-answer-cases-inventory.ts";

const context = (name: string) => {
  const found = inventoryAnswerCases.find((entry) => entry.name === `inventoryItem ${name}`);
  if (found?.context.scope !== "inventoryItem") throw new Error(name);
  return found.context;
};

describe("AI-15 inventoryItem demo answer (D995)", () => {
  it("quotes the FA-2 NOTEBOOK balance, each kind and the current layers", () => {
    const { zh, en } = demoInventoryItem(context("FA-2"));
    expect(zh.text).toContain("目前结存数量 60，金额 600.00 CNY，平均单位成本 10.00。");
    expect(zh.text).toContain("销售退货 1 笔，数量 10，金额 100.00");
    expect(zh.text).toContain("2026-01-05 入账的一层剩 50 / 500.00");
    expect(zh.text).not.toContain("回溯");
    expect(en.text).toContain("Now the balance is 60 units worth 600.00 CNY, average cost 10.00.");
    expect(en.text).toContain("issues 1, quantity −150, value −1,500.00");
    expect(en.principles).toContain("first in, first out");
  });

  it("says there are no movements, no average with no stock, and layers not rolled back", () => {
    const { zh, en } = demoInventoryItem(context("empty"));
    expect(zh.text).toContain("截至 2026-01-01，结存数量 0，金额 0.00 CNY，没有结存，无平均成本。");
    expect(zh.text).toContain("无平均成本。没有收发。目前没有剩余成本层。");
    expect(zh.text).toContain("目前没有剩余成本层。成本层是当前状态，没有回溯到该日。");
    expect(en.text).toContain("no average cost. No movements. No cost layers are left.");
    expect(en.text).toContain("The layers are current, not rolled back to that day.");
  });

  it("lists what fits of the widest lists and counts every item left out", () => {
    for (const [language, entry, more] of [
      ["zh", " 笔，数量", /另有 (\d+) 项见页面表格/gu],
      ["en", ", quantity", /(\d+) more in the table on the page/gu],
    ] as const) {
      const { text } = demoInventoryItem(context("widest"))[language];
      const [kinds, layers] = [...text.matchAll(more)].map((match) => Number(match[1]));
      expect(text.split(entry).length - 1 + (kinds ?? 0)).toBe(12);
      expect(text.split(" / ").length - 1 + (layers ?? 0)).toBe(10);
    }
  });
});
