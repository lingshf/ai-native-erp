import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoTradeInvoiceList } from "../src/demo-ai-trade-invoice-list.ts";
import {
  tradeInvoiceListAnswerCases,
  tradeInvoiceListSample,
} from "./support/demo-answer-cases-trade-invoice-list.ts";

const context = (name: string) => {
  const found = tradeInvoiceListAnswerCases.find(
    (entry) => entry.name === `tradeInvoiceList ${name}`,
  );
  if (found?.context.scope !== "tradeInvoiceList") throw new Error(name);
  return found.context;
};

describe("AI-18 tradeInvoiceList demo answer (D1021)", () => {
  it("leads with the count and each group's gross, then the open balance and overdue buckets", () => {
    const { zh, en } = demoTradeInvoiceList(tradeInvoiceListSample);
    expect(zh.text).toContain("当前筛选下共 7 张发票，按方向与币种分别说明，不同币种不相加。");
    expect(zh.text).toContain(
      "应付 CNY 3 张，含税合计 3,000.00；未结余额 1,500.00，最大的逾期段是逾期 31–60 天 1,000.00，91 天以上为 0",
    );
    expect(zh.text).toContain(
      "应收 CNY 3 张，含税合计 3,000.00，其中 1 张已冲销；未结余额 2,200.00，最大的逾期段是逾期 91 天以上 2,000.00，91 天以上有 2,000.00",
    );
    expect(zh.text).toContain("应收 USD 1 张，含税合计 120.50；未结余额 120.50，没有逾期");
    expect(en.text).toContain("7 invoices under the current filter");
    expect(en.text).toContain(
      "AP CNY: 3 invoices, gross 3,000.00; open 1,500.00, most is 31–60 days overdue (1,000.00), 91+ days is 0",
    );
    expect(en.text).toContain(
      "AR CNY: 3 invoices, gross 3,000.00, 1 of them cancelled; open 2,200.00, most is 91+ days overdue (2,000.00), 91+ days 2,000.00",
    );
    expect(en.text).toContain("AR USD: 1 invoice, gross 120.50; open 120.50, nothing overdue");
  });

  it("never adds amounts across currencies", () => {
    const { zh, en } = demoTradeInvoiceList(tradeInvoiceListSample);
    for (const text of [zh.text, en.text]) {
      expect(text).not.toContain("3,120.50");
      expect(text).not.toContain("6,120.50");
      expect(text).not.toContain("6,000.00");
    }
  });

  it("words the empty list and a party filter without naming the party", () => {
    const { zh, en } = demoTradeInvoiceList(context("empty"));
    expect(zh.text).toContain("已按往来单位筛选。当前筛选下没有发票。");
    expect(en.text).toContain(
      "The list is filtered by a party. There are no invoices under the current filter.",
    );
  });

  it("keeps the groups that fit and names the rest", () => {
    const { zh, en } = demoTradeInvoiceList(context("widest"));
    expect(zh.text).toMatch(/另有 \d+ 项见页面表格/u);
    expect(en.text).toMatch(/\d+ more in the table on the page/u);
  });

  it("explains open balance and ageing only when teaching", () => {
    for (const language of ["zh", "en"] as const) {
      const on = demoInterpretAnswer({ ...tradeInvoiceListSample, language, teaching: true });
      const off = demoInterpretAnswer({ ...tradeInvoiceListSample, language, teaching: false });
      expect(on).toContain(language === "zh" ? "会计原理" : "Accounting principles");
      expect(off).not.toContain(language === "zh" ? "会计原理" : "Accounting principles");
    }
    const { zh } = demoTradeInvoiceList(tradeInvoiceListSample);
    for (const principle of [
      "未结余额 = 发票金额减已收付与核销",
      "逾期天数按营业日与到期日计算",
      "账龄表按截止日回溯，本解读用当前未结余额",
    ])
      expect(zh.principles).toContain(principle);
  });
});
