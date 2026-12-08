import type { TradeSettlementContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Allocation = TradeSettlementContext["allocations"][number];

const nonZero = (amount: string) => /[1-9]/u.test(amount);

/** The cash paid or received and the amount settled come first (D1072 readability). */
function headline(language: DemoLanguage, context: TradeSettlementContext) {
  const { side, currency } = context;
  const [gross, cash] = [context.gross, context.cash].map(demoAmount);
  if (language === "zh")
    return `这笔${side === "AP" ? "付款" : "收款"}核销 ${gross} ${currency}，实${side === "AP" ? "付" : "收"}现金 ${cash}。`;
  return ` This ${side === "AP" ? "payment" : "receipt"} settles ${gross} ${currency} for ${cash} in cash.`;
}

/** A taken discount lowers the cash; each settled amount is its net amount plus its tax. */
function discountText(language: DemoLanguage, context: TradeSettlementContext) {
  if (!nonZero(context.discount)) return "";
  const discount = demoAmount(context.discount);
  const first = context.allocations[0];
  const [net, tax] = first ? [first.net, first.tax].map(demoAmount) : ["0", "0"];
  if (language === "zh")
    return `现金折扣 ${discount} 减少了现金（现金 = 核销金额 − 折扣）；每项核销金额由不含税金额与税额构成，如第 1 项 ${net} + ${tax}。`;
  return ` The cash discount of ${discount} lowers the cash (cash = settled − discount); each settled amount is its net amount plus tax, e.g. item 1 is ${net} + ${tax}.`;
}

/** Partly settled items keep a balance open; the first one is named with its amounts. */
function remainingText(language: DemoLanguage, allocations: readonly Allocation[]) {
  const partial = allocations.filter((allocation) => nonZero(allocation.remainingGross));
  const first = partial[0];
  if (!first) return "";
  const at = allocations.indexOf(first) + 1;
  const [settled, left] = [first.settledGross, first.remainingGross].map(demoAmount);
  if (language === "zh")
    return `${partial.length} 项为部分核销，如第 ${at} 项累计核销 ${settled}，仍余 ${left} 挂在未结项上。`;
  return ` ${partial.length} item(s) are settled in part: item ${at} has ${settled} settled to date and ${left} still open.`;
}

/** The net realized exchange difference, gain or loss by `realizedEffect`. */
function fxText(language: DemoLanguage, fx: TradeSettlementContext["fx"]) {
  if (!fx) return "";
  const amount = `${demoAmount(fx.realized)} ${fx.accountingCurrency}`;
  if (language === "zh") {
    if (fx.realizedEffect === "none") return `核销汇率 ${fx.rate}，没有已实现汇兑损益。`;
    return `核销汇率 ${fx.rate}，已实现汇兑${fx.realizedEffect === "gain" ? "收益" : "损失"} ${amount}，来自核销汇率与原记账汇率之差。`;
  }
  if (fx.realizedEffect === "none")
    return ` The settlement rate is ${fx.rate}, with no realized exchange difference.`;
  return ` At the settlement rate of ${fx.rate}, a realized exchange ${fx.realizedEffect} of ${amount} comes from the gap to the rate the items were booked at.`;
}

function unlistedText(language: DemoLanguage, context: TradeSettlementContext) {
  const rest = context.itemCount - context.allocations.length;
  if (rest <= 0) return "";
  return language === "zh"
    ? `共 ${context.itemCount} 项，另 ${rest} 项见页面表格。`
    : ` ${context.itemCount} items; ${rest} more are in the page's table.`;
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：现金折扣是提早付款换来的优惠，它减少实付 / 实收的现金，冲减的未结项仍按价税合计结清；外币未结项按原记账汇率入账，核销时按核销汇率结清，两者之差在核销时实现为汇兑损益。",
  en: "Accounting principles: a cash discount is the reward for paying early; it lowers the cash paid or received while the open item is still settled at its gross amount. A foreign-currency open item is booked at its original rate and settled at the settlement rate, so the gap is realized as an exchange gain or loss when it is settled.",
};

/**
 * AI-23 (D1072): the demo interpretation of one settlement preview, leading with the cash and the
 * amount settled, then the discount, any open balance and the realized exchange difference.
 */
export function demoTradeSettlement(context: TradeSettlementContext): Script {
  const body = (language: DemoLanguage) =>
    [
      headline(language, context),
      discountText(language, context),
      remainingText(language, context.allocations),
      fxText(language, context.fx),
      unlistedText(language, context),
    ].join("");
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这份核销预览的数字填进来，不是真实分析。${body("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with this settlement preview's numbers filled in, not a real analysis.${body("en")}`,
      principles: principles.en,
    },
  };
}
