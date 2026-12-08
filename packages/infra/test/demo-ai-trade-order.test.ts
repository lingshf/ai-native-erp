import { describe, expect, it } from "vitest";
import { demoTradeOrder } from "../src/demo-ai-trade-order.ts";
import { tradeOrderAnswerCases } from "./support/demo-answer-cases-trade-order.ts";

const context = (name: string) => {
  const found = tradeOrderAnswerCases.find((entry) => entry.name === `tradeOrder ${name}`);
  if (found?.context.scope !== "tradeOrder") throw new Error(name);
  return found.context;
};

describe("AI-16 tradeOrder demo answer (D1008)", () => {
  it("quotes the side, gross total, status, each line's uninvoiced quantity and the credit", () => {
    const { zh, en } = demoTradeOrder(context("partial"));
    expect(zh.text).toContain(
      "这是一张销售订单，共 2 行，单价不含税，含税合计 169.50 CNY，部分开票。",
    );
    expect(zh.text).toContain("第 1 行未开票 6；第 2 行未开票 5。");
    expect(zh.text).toContain("贷项");
    expect(zh.text).not.toContain("见页面表格");
    expect(en.text).toContain(
      "This is a sales order of 2 lines, prices exclude tax, gross 169.50 CNY, partly invoiced.",
    );
    expect(en.text).toContain("Line 1 has 6 to invoice; line 2 has 5 to invoice.");
    expect(en.text).toContain("credited after invoicing");
    expect(zh.principles).toContain("订单本身不过账");
    expect(en.principles).toContain("partial invoicing");
    expect(en.principles).toContain("tax-inclusive");
  });

  it("names the omitted lines and counts every listed line left out", () => {
    for (const [language, entry, omitted, more] of [
      ["zh", "未开票 −", "另有 90 行见页面表格", /另有 (\d+) 项见页面表格/gu],
      [
        "en",
        " to invoice",
        "90 more lines are on the page",
        /(\d+) more in the table on the page/gu,
      ],
    ] as const) {
      const { text } = demoTradeOrder(context("widest"))[language];
      expect(text).toContain(omitted);
      const left = [...text.matchAll(more)].map((match) => Number(match[1]))[0] ?? 0;
      expect(text.split(entry).length - 1 + left).toBe(10);
    }
  });
});
