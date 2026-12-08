import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoTradeInvoice } from "../src/demo-ai-trade-invoice.ts";
import { tradeInvoiceAnswerCases } from "./support/demo-answer-cases-trade-invoice.ts";

const context = (name: string) => {
  const found = tradeInvoiceAnswerCases.find((entry) => entry.name === `tradeInvoice ${name}`);
  if (found?.context.scope !== "tradeInvoice") throw new Error(name);
  return found.context;
};

describe("AI-21 tradeInvoice demo answer (D1038)", () => {
  it("leads with the gross total, what is left and an overdue invoice's due date and days", () => {
    const { zh, en } = demoTradeInvoice(context("sample"));
    expect(zh.text).toContain(
      "这张销售发票价税合计 1,695.00 CNY，还欠 1,130.00；已于 2026-03-01 到期，逾期 9 天。",
    );
    expect(zh.text).toContain("已收付款 1 笔，实收付 565.00，现金折扣 0.00。");
    expect(zh.text).toContain(
      "共 2 行：第 1 行 10 × 100，含税 1,130.00；第 2 行 5 × 100，含税 565.00。",
    );
    expect(zh.text).not.toContain("调整：");
    expect(en.text).toContain(
      "This sales invoice totals 1,695.00 CNY gross with 1,130.00 still open",
    );
    expect(en.text).toContain("it fell due on 2026-03-01 and is 9 days overdue.");
    expect(en.text).toContain(" Payments: 1, 565.00 in cash, 0.00 cash discount.");
  });

  it("words each state as the task book does", () => {
    const notYet = { ...context("sample"), overdueDays: 0, businessDay: "2026-02-20" };
    expect(demoTradeInvoice(notYet).zh.text).toContain("到期日 2026-03-01，尚未逾期");
    expect(demoTradeInvoice(notYet).en.text).toContain("not overdue yet");
    const today = { ...context("sample"), overdueDays: 0, businessDay: "2026-03-01" };
    expect(demoTradeInvoice(today).zh.text).toContain("到期日 2026-03-01，今天到期");
    expect(demoTradeInvoice(today).en.text).toContain("it is due today, 2026-03-01");
    const settled = demoTradeInvoice(context("widest settled"));
    expect(settled.zh.text).toContain("已全部结清");
    expect(settled.en.text).toContain("it is fully settled");
    const cancelled = demoTradeInvoice(context("widest cancelled"));
    expect(cancelled.zh.text).toContain("已冲销 / 取消，不再有余额");
    expect(cancelled.en.text).toContain("has no balance left");
  });

  it("names credits and applications with their amounts", () => {
    const credited = {
      ...context("sample"),
      actions: {
        ...context("sample").actions,
        credit: { count: 1, gross: "113.00" },
        apply: { count: 2, gross: "113.00" },
      },
    };
    const { zh, en } = demoTradeInvoice(credited);
    expect(zh.text).toContain("调整：贷项 1 笔 113.00，核销 2 笔 113.00。");
    expect(en.text).toContain(" Adjustments: credit 1× 113.00, apply 2× 113.00.");
  });

  it("names the lines not sent", () => {
    const { zh, en } = demoTradeInvoice(context("widest open, overdue"));
    expect(zh.text).toContain("共 100 行：");
    expect(zh.text).toContain("另有 90 行见页面表格。");
    expect(en.text).toContain("90 more lines are in the page's table.");
  });

  it("explains invoices, payments and credits only when teaching", () => {
    for (const language of ["zh", "en"] as const) {
      const on = demoInterpretAnswer({ ...context("sample"), language, teaching: true });
      const off = demoInterpretAnswer({ ...context("sample"), language, teaching: false });
      expect(on).toContain(language === "zh" ? "会计原理" : "Accounting principles");
      expect(off).not.toContain(language === "zh" ? "会计原理" : "Accounting principles");
    }
    const { principles } = demoTradeInvoice(context("sample")).zh;
    expect(principles).toContain(
      "发票过账确认应收 / 应付，收付款与核销只冲减未结项，不再确认收入或费用",
    );
    expect(principles).toContain("贷项生成独立的贷项未结项，核销后才冲减原发票余额");
  });
});
