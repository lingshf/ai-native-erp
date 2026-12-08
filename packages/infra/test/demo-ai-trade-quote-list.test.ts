import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoTradeQuoteList } from "../src/demo-ai-trade-quote-list.ts";
import {
  tradeQuoteListAnswerCases,
  tradeQuoteListSample,
} from "./support/demo-answer-cases-trade-quote-list.ts";

const context = (name: string) => {
  const found = tradeQuoteListAnswerCases.find((entry) => entry.name === `tradeQuoteList ${name}`);
  if (found?.context.scope !== "tradeQuoteList") throw new Error(name);
  return found.context;
};

describe("AI-20 tradeQuoteList demo answer (D1032)", () => {
  it("leads with the business day, count and each group's gross, then the three statuses", () => {
    const { zh, en } = demoTradeQuoteList(tradeQuoteListSample);
    expect(zh.text).toContain(
      "截至营业日 2026-03-10（状态按这一天判定），共 7 张报价，按币种分别说明，不同币种不相加。",
    );
    expect(zh.text).toContain(
      "CNY 6 张，价税合计 6,780.00；其中有效 3 张 3,390.00，已过期 2 张 2,260.00，已转订单 1 张 1,130.00；还可能成交的是有效报价的 3,390.00",
    );
    expect(zh.text).toContain(
      "USD 1 张，价税合计 113.00；其中有效 1 张 113.00，已过期 0 张 0.00，已转订单 0 张 0.00；还可能成交的是有效报价的 113.00",
    );
    expect(en.text).toContain(
      "As of business day 2026-03-10 (statuses are dated by it), 7 quotes by currency",
    );
    expect(en.text).toContain(
      "CNY: 6 quotes, gross 6,780.00; open 3 (3,390.00), expired 2 (2,260.00), converted to orders 1 (1,130.00); the open 3,390.00 may still close",
    );
    expect(en.text).toContain(
      "USD: 1 quote, gross 113.00; open 1 (113.00), expired 0 (0.00), converted to orders 0 (0.00); the open 113.00 may still close",
    );
  });

  it("never adds amounts across currencies", () => {
    const { zh, en } = demoTradeQuoteList(tradeQuoteListSample);
    for (const text of [zh.text, en.text]) {
      expect(text).not.toContain("6,893.00");
      expect(text).not.toContain("3,503.00");
    }
  });

  it("words the empty list with its business day", () => {
    const { zh, en } = demoTradeQuoteList(context("empty"));
    expect(zh.text).toContain("截至营业日 2026-03-10，目前没有报价。");
    expect(en.text).toContain("As of business day 2026-03-10 there are no quotes yet.");
  });

  it("keeps the groups that fit and names the rest", () => {
    const { zh, en } = demoTradeQuoteList(context("widest"));
    expect(zh.text).toMatch(/另有 \d+ 项见页面表格/u);
    expect(en.text).toMatch(/\d+ more in the table on the page/u);
  });

  it("explains quotes, validity and the conversion rate only when teaching", () => {
    for (const language of ["zh", "en"] as const) {
      const on = demoInterpretAnswer({ ...tradeQuoteListSample, language, teaching: true });
      const off = demoInterpretAnswer({ ...tradeQuoteListSample, language, teaching: false });
      expect(on).toContain(language === "zh" ? "会计原理" : "Accounting principles");
      expect(off).not.toContain(language === "zh" ? "会计原理" : "Accounting principles");
    }
    const { zh } = demoTradeQuoteList(tradeQuoteListSample);
    for (const principle of [
      "报价不记账，转成订单后也不记账，开票后才形成应收",
      "有效期最后一天仍有效，过期后不能再转订单",
      "转换率 = 已转订单张数 / 报价张数，是销售漏斗的一环",
    ])
      expect(zh.principles).toContain(principle);
  });
});
