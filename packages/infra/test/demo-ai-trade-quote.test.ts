import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoTradeQuote } from "../src/demo-ai-trade-quote.ts";
import { tradeQuoteAnswerCases } from "./support/demo-answer-cases-trade-quote.ts";

const context = (name: string) => {
  const found = tradeQuoteAnswerCases.find((entry) => entry.name === `tradeQuote ${name}`);
  if (found?.context.scope !== "tradeQuote") throw new Error(name);
  return found.context;
};

describe("AI-17 tradeQuote demo answer (D1012)", () => {
  it("leads with the gross total and an open quote's valid-until date and days left", () => {
    const { zh, en } = demoTradeQuote(context("sample"));
    expect(zh.text).toContain(
      "这张报价含税合计 1,695.00 CNY（不含税 1,500.00，税额 195.00），有效期至 2026-04-09，还有 30 天。",
    );
    expect(zh.text).toContain(
      "共 2 行：第 1 行 10 × 100，含税 1,130.00；第 2 行 5 × 100，含税 565.00。",
    );
    expect(zh.text).toContain("单价不含税。");
    expect(en.text).toContain("This quote totals 1,695.00 CNY gross");
    expect(en.text).toContain("it is valid until 2026-04-09, 30 days left.");
  });

  it("words each status as the task book does", () => {
    const today = { ...context("sample"), daysToExpiry: 0 };
    expect(demoTradeQuote(today).zh.text).toContain("有效期至 2026-04-09，今天到期");
    expect(demoTradeQuote(today).en.text).toContain("expires today");
    const expired = demoTradeQuote(context("widest expired"));
    expect(expired.zh.text).toContain("已于 2026-12-30 过期，不能再转订单，可另开新报价");
    expect(expired.en.text).toContain("can no longer be converted");
    const converted = demoTradeQuote(context("widest converted"));
    expect(converted.zh.text).toContain("已转成销售订单");
    expect(converted.en.text).toContain("converted to a sales order");
  });

  it("names the lines not sent", () => {
    const { zh, en } = demoTradeQuote(context("widest open"));
    expect(zh.text).toContain("共 100 行：");
    expect(zh.text).toContain("另有 90 行见页面表格。");
    expect(en.text).toContain("90 more lines are in the page's table.");
  });

  it("explains posting and tax-inclusive prices only when teaching", () => {
    for (const language of ["zh", "en"] as const) {
      const on = demoInterpretAnswer({ ...context("sample"), language, teaching: true });
      const off = demoInterpretAnswer({ ...context("sample"), language, teaching: false });
      expect(on).toContain(language === "zh" ? "会计原理" : "Accounting principles");
      expect(off).not.toContain(language === "zh" ? "会计原理" : "Accounting principles");
    }
    expect(demoTradeQuote(context("sample")).zh.principles).toContain(
      "报价不过账、不占库存，转成订单也不过账，开票时才确认应收与收入",
    );
  });
});
