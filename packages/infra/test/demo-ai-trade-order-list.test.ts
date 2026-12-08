import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoTradeOrderList } from "../src/demo-ai-trade-order-list.ts";
import {
  tradeOrderListAnswerCases,
  tradeOrderListSample,
} from "./support/demo-answer-cases-trade-order-list.ts";

const context = (name: string) => {
  const found = tradeOrderListAnswerCases.find((entry) => entry.name === `tradeOrderList ${name}`);
  if (found?.context.scope !== "tradeOrderList") throw new Error(name);
  return found.context;
};

describe("AI-19 tradeOrderList demo answer (D1026)", () => {
  it("leads with the count and each group's gross, then the three invoicing statuses", () => {
    const { zh, en } = demoTradeOrderList(tradeOrderListSample);
    expect(zh.text).toContain("当前筛选下共 9 张订单，按方向与币种分别说明，不同币种不相加。");
    expect(zh.text).toContain(
      "采购 CNY 4 张，价税合计 4,520.00；其中未开票 2 张 2,260.00，部分开票 1 张 1,130.00，全部开票 1 张 1,130.00，仍有未开完票的金额",
    );
    expect(zh.text).toContain(
      "销售 CNY 4 张，价税合计 4,520.00；其中未开票 0 张 0.00，部分开票 0 张 0.00，全部开票 4 张 4,520.00，已全部开票",
    );
    expect(zh.text).toContain(
      "销售 USD 1 张，价税合计 113.00；其中未开票 0 张 0.00，部分开票 1 张 113.00，全部开票 0 张 0.00，仍有未开完票的金额",
    );
    expect(en.text).toContain("9 orders under the current filter");
    expect(en.text).toContain(
      "AP CNY: 4 orders, gross 4,520.00; not invoiced 2 (2,260.00), partly invoiced 1 (1,130.00), fully invoiced 1 (1,130.00); some is still to invoice",
    );
    expect(en.text).toContain(
      "AR CNY: 4 orders, gross 4,520.00; not invoiced 0 (0.00), partly invoiced 0 (0.00), fully invoiced 4 (4,520.00); all invoiced",
    );
    expect(en.text).toContain(
      "AR USD: 1 order, gross 113.00; not invoiced 0 (0.00), partly invoiced 1 (113.00), fully invoiced 0 (0.00); some is still to invoice",
    );
  });

  it("never adds amounts across currencies", () => {
    const { zh, en } = demoTradeOrderList(tradeOrderListSample);
    for (const text of [zh.text, en.text]) {
      expect(text).not.toContain("4,633.00");
      expect(text).not.toContain("9,040.00");
      expect(text).not.toContain("9,153.00");
    }
  });

  it("words the empty list, a party filter and a status filter without naming the party", () => {
    const { zh, en } = demoTradeOrderList(context("empty"));
    expect(zh.text).toContain("已按往来单位筛选。只看未开票的订单。当前筛选下没有订单。");
    expect(en.text).toContain(
      "The list is filtered by a party. Only not invoiced orders are shown. There are no orders under the current filter.",
    );
  });

  it("keeps the groups that fit and names the rest", () => {
    const { zh, en } = demoTradeOrderList(context("widest"));
    expect(zh.text).toMatch(/另有 \d+ 项见页面表格/u);
    expect(en.text).toMatch(/\d+ more in the table on the page/u);
  });

  it("explains that orders are not posted only when teaching", () => {
    for (const language of ["zh", "en"] as const) {
      const on = demoInterpretAnswer({ ...tradeOrderListSample, language, teaching: true });
      const off = demoInterpretAnswer({ ...tradeOrderListSample, language, teaching: false });
      expect(on).toContain(language === "zh" ? "会计原理" : "Accounting principles");
      expect(off).not.toContain(language === "zh" ? "会计原理" : "Accounting principles");
    }
    const { zh } = demoTradeOrderList(tradeOrderListSample);
    for (const principle of [
      "订单不记账，开票后才形成应收应付",
      "开票状态按订单行已开票数量（已扣贷项）判定",
      "未开票金额是尚未确认的收入或成本",
    ])
      expect(zh.principles).toContain(principle);
  });
});
