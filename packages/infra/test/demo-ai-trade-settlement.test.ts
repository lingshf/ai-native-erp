import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  foreignPayment,
  foreignReceipt,
  fullWithDiscount,
  partial,
} from "./support/demo-answer-cases-trade-settlement.ts";

// AI-23 (D1072 §5): each case quotes its own amounts in both languages; principles only with teaching.
describe("demoTradeSettlement", () => {
  it("quotes the cash, the discount and the net plus tax of a discounted settlement", () => {
    const zh = demoInterpretAnswer({ ...fullWithDiscount, teaching: false });
    expect(zh).toMatch(/^演示解读：/u);
    expect(zh).toContain("这笔收款核销 1,130.00 CNY，实收现金 1,110.00。");
    expect(zh).toContain("现金折扣 20.00 减少了现金");
    expect(zh).toContain("如第 1 项 1,000.00 + 130.00");
    const en = demoInterpretAnswer({ ...fullWithDiscount, language: "en", teaching: false });
    expect(en).toContain("This receipt settles 1,130.00 CNY for 1,110.00 in cash.");
    expect(en).toContain("The cash discount of 20.00 lowers the cash");
    expect(en).toContain("item 1 is 1,000.00 + 130.00");
  });

  it("names a partly settled item with its settled and remaining amounts", () => {
    const zh = demoInterpretAnswer({ ...partial, teaching: false });
    expect(zh).toContain("这笔付款核销 1,695.00 CNY，实付现金 1,695.00。");
    expect(zh).toContain("1 项为部分核销，如第 2 项累计核销 565.00，仍余 565.00 挂在未结项上。");
    expect(zh).not.toContain("现金折扣");
    const en = demoInterpretAnswer({ ...partial, language: "en", teaching: false });
    expect(en).toContain("item 2 has 565.00 settled to date and 565.00 still open.");
  });

  it("says loss for the payment and gain for the receipt, with the rate and amount", () => {
    expect(demoInterpretAnswer({ ...foreignPayment, teaching: false })).toContain(
      "核销汇率 7.20000000，已实现汇兑损失 120.00 CNY",
    );
    expect(demoInterpretAnswer({ ...foreignReceipt, teaching: false })).toContain(
      "核销汇率 7.20000000，已实现汇兑收益 120.00 CNY",
    );
    expect(demoInterpretAnswer({ ...foreignPayment, language: "en", teaching: false })).toContain(
      "At the settlement rate of 7.20000000, a realized exchange loss of 120.00 CNY",
    );
    expect(demoInterpretAnswer({ ...foreignReceipt, language: "en", teaching: false })).toContain(
      "a realized exchange gain of 120.00 CNY",
    );
  });

  it("adds the accounting principles only with teaching on", () => {
    for (const context of [fullWithDiscount, partial, foreignPayment, foreignReceipt]) {
      expect(demoInterpretAnswer(context)).toContain("\n\n会计原理：");
      expect(demoInterpretAnswer({ ...context, teaching: false })).not.toContain("会计原理");
      const en = { ...context, language: "en" } as const;
      expect(demoInterpretAnswer(en)).toContain("\n\nAccounting principles:");
      expect(demoInterpretAnswer({ ...en, teaching: false })).not.toContain(
        "Accounting principles",
      );
    }
  });
});
