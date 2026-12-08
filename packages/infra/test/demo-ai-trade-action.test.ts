import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  advance,
  apply,
  cancel,
  credit,
  elevenChanges,
  foreignAdvance,
  foreignApply,
  foreignCredit,
  reverse,
} from "./support/demo-answer-cases-trade-action.ts";

const off = { teaching: false } as const;
const en = { language: "en", teaching: false } as const;

// AI-24 (D1079 §6): each kind quotes its own amounts in both languages; principles only with teaching.
describe("demoTradeAction", () => {
  it("leads with the kind and amount, and an advance opens a new item", () => {
    const zh = demoInterpretAnswer({ ...advance, ...off });
    expect(zh).toMatch(/^演示解读：/u);
    expect(zh).toContain("这项预付 / 预收调整的金额为 500.00 CNY。");
    expect(zh).toContain("预付 / 预收款新开，余额 500.00");
    expect(demoInterpretAnswer({ ...advance, ...en })).toContain(
      "This advance adjusts 500.00 CNY. It comes before any invoice and opens a new item: the advance opens with 500.00.",
    );
  });

  it("quotes a credit's net and tax, the new credit item and the return cost and margin", () => {
    const zh = demoInterpretAnswer({ ...credit, ...off });
    expect(zh).toContain("第 1 行不含税 100.00、税额 13.00；贷项新开，余额 113.00。");
    expect(zh).toContain("退货成本 60.00，毛利影响 −40.00（本位币）。");
    const text = demoInterpretAnswer({ ...credit, ...en });
    expect(text).toContain("Line 1 is 100.00 net plus 13.00 tax; the credit opens with 113.00.");
    expect(text).toContain("The returned goods cost 60.00 and change gross margin by −40.00");
  });

  it("names both balances of an apply, the cancelled balance and the restored ones", () => {
    expect(demoInterpretAnswer({ ...apply, ...off })).toContain(
      "冲抵让两边余额同时减少：预付 / 预收款余额 500.00 → 200.00；发票余额 1,130.00 → 830.00。",
    );
    expect(demoInterpretAnswer({ ...apply, ...en })).toContain(
      "the advance goes from 500.00 to 200.00; the invoice goes from 1,130.00 to 830.00.",
    );
    expect(demoInterpretAnswer({ ...cancel, ...off })).toContain(
      "取消前余额 1,130.00，取消后状态为已取消。",
    );
    expect(demoInterpretAnswer({ ...cancel, ...en })).toContain(
      "The item had 1,130.00 open and is now cancelled.",
    );
    expect(demoInterpretAnswer({ ...reverse, ...off })).toContain(
      "各项余额恢复为 1,130.00、1,130.00。",
    );
    expect(demoInterpretAnswer({ ...reverse, ...en })).toContain(
      "the balances come back to 1,130.00, 1,130.00.",
    );
  });

  it("quotes the rate and accounting amount, or the realized loss, of a foreign action", () => {
    expect(demoInterpretAnswer({ ...foreignAdvance, ...off })).toContain(
      "按记账日汇率 7.20000000 折合本位币 3,600.00 CNY。",
    );
    expect(demoInterpretAnswer({ ...foreignAdvance, ...en })).toContain(
      "At the accounting date's rate of 7.20000000 this is 3,600.00 CNY in the accounting currency.",
    );
    const credit = demoInterpretAnswer({ ...foreignCredit, ...off });
    expect(credit).toContain(
      "按原发票入账汇率 7.10000000（预览采用的汇率）折合本位币 802.30 CNY。",
    );
    expect(credit).not.toContain("记账日汇率");
    expect(demoInterpretAnswer({ ...foreignCredit, ...en })).toContain(
      "At the original invoice's booked rate of 7.10000000, which the preview uses, this is 802.30 CNY in the accounting currency.",
    );
    expect(demoInterpretAnswer({ ...foreignCredit, ...off })).not.toContain("退货成本");
    expect(demoInterpretAnswer({ ...foreignApply, ...off })).toContain(
      "已实现汇兑损失 12.00 CNY。",
    );
    expect(demoInterpretAnswer({ ...foreignApply, ...en })).toContain(
      "It realizes an exchange loss of 12.00 CNY.",
    );
  });

  it("says the rest of 11 changes are on the page", () => {
    expect(demoInterpretAnswer({ ...elevenChanges, ...off })).toContain(
      "共 11 项变化，其余见页面表格。",
    );
    expect(demoInterpretAnswer({ ...elevenChanges, ...en })).toContain(
      "11 changes; the rest are in the page's tables.",
    );
  });

  it("adds the accounting principles only with teaching on", () => {
    for (const context of [advance, credit, apply, cancel, reverse]) {
      expect(demoInterpretAnswer(context)).toContain("\n\n会计原理：");
      expect(demoInterpretAnswer({ ...context, ...off })).not.toContain("会计原理");
      const english = { ...context, language: "en" } as const;
      expect(demoInterpretAnswer(english)).toContain("\n\nAccounting principles:");
      expect(demoInterpretAnswer({ ...english, teaching: false })).not.toContain(
        "Accounting principles",
      );
    }
  });
});
