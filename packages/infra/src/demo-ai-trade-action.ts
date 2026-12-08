import type { TradeActionContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Change = TradeActionContext["changes"][number];

const kindNames = {
  zh: { advance: "预付 / 预收", credit: "贷项", apply: "冲抵", cancel: "取消", reverse: "反向" },
  en: {
    advance: "advance",
    credit: "credit",
    apply: "apply",
    cancel: "cancel",
    reverse: "reversal",
  },
} as const;
const itemNames = {
  zh: { invoice: "发票", advance: "预付 / 预收款", credit: "贷项" },
  en: { invoice: "invoice", advance: "advance", credit: "credit" },
} as const;
const statusNames = {
  zh: { open: "未结", settled: "已结清", cancelled: "已取消" },
  en: { open: "open", settled: "settled", cancelled: "cancelled" },
} as const;

/** The kind of adjustment and its amount come first (D1079 readability). */
function headline(language: DemoLanguage, { kind, gross, currency }: TradeActionContext) {
  const amount = `${demoAmount(gross)} ${currency}`;
  return language === "zh"
    ? `这项${kindNames.zh[kind]}调整的金额为 ${amount}。`
    : ` This ${kindNames.en[kind]} adjusts ${amount}.`;
}

/** One item's remaining balance before → after, with its type. */
function move(language: DemoLanguage, { itemKind, beforeRemaining, afterRemaining }: Change) {
  const after = demoAmount(afterRemaining);
  const before = beforeRemaining === null ? null : demoAmount(beforeRemaining);
  if (language === "zh")
    return `${itemNames.zh[itemKind]}${before === null ? `新开，余额 ${after}` : `余额 ${before} → ${after}`}`;
  return `the ${itemNames.en[itemKind]} ${before === null ? `opens with ${after}` : `goes from ${before} to ${after}`}`;
}

const advanceText = (language: DemoLanguage, first: Change) =>
  language === "zh"
    ? `它在付款或收款早于发票时产生一个新的未结项：${move("zh", first)}。`
    : ` It comes before any invoice and opens a new item: ${move("en", first)}.`;

/** A credit opens its own item; the invoice's balance falls only once the credit is applied. */
function creditText(language: DemoLanguage, context: TradeActionContext) {
  const line = context.creditLines?.[0];
  const [net, tax] = line ? [line.net, line.tax].map(demoAmount) : ["0", "0"];
  const returned = context.creditLines?.find((credit) => credit.returnCost !== undefined);
  const cost = demoAmount(returned?.returnCost ?? "0");
  const margin = returned?.marginEffect && demoAmount(returned.marginEffect);
  const moved = context.changes.filter(
    (change) => change.beforeRemaining !== change.afterRemaining,
  );
  const moves = moved.slice(0, 2).map((change) => move(language, change));
  if (language === "zh")
    return `第 1 行不含税 ${net}、税额 ${tax}；${moves.join("；")}。${returned ? `退货成本 ${cost}${margin ? `，毛利影响 ${margin}` : ""}（本位币）。` : ""}`;
  const returnText = returned
    ? ` The returned goods cost ${cost}${margin ? ` and change gross margin by ${margin}` : ""} (accounting currency).`
    : "";
  return ` Line 1 is ${net} net plus ${tax} tax; ${moves.join("; ")}.${returnText}`;
}

function applyText(language: DemoLanguage, changes: readonly Change[]) {
  const [first, second] = changes;
  const moves = [first, second].flatMap((change) => (change ? [move(language, change)] : []));
  return language === "zh"
    ? `冲抵让两边余额同时减少：${moves.join("；")}。`
    : ` Applying lowers both balances: ${moves.join("; ")}.`;
}

function cancelText(language: DemoLanguage, first: Change) {
  const before = demoAmount(first.beforeRemaining ?? "0");
  return language === "zh"
    ? `取消前余额 ${before}，取消后状态为${statusNames.zh[first.status]}。`
    : ` The item had ${before} open and is now ${statusNames.en[first.status]}.`;
}

function reverseText(language: DemoLanguage, changes: readonly Change[]) {
  const restored = changes.map((change) => demoAmount(change.afterRemaining));
  return language === "zh"
    ? `反向撤销核销，各项余额恢复为 ${restored.join("、")}。`
    : ` Reversing undoes the settlement; the balances come back to ${restored.join(", ")}.`;
}

/** What the action does to the balances, by kind. */
function kindText(language: DemoLanguage, context: TradeActionContext) {
  const first = context.changes[0];
  if (!first) return "";
  switch (context.kind) {
    case "advance":
      return advanceText(language, first);
    case "credit":
      return creditText(language, context);
    case "apply":
      return applyText(language, context.changes);
    case "cancel":
      return cancelText(language, first);
    case "reverse":
      return reverseText(language, context.changes);
  }
}

/**
 * An advance's rate of its accounting date or a credit's original invoice rate, with the
 * accounting amount; or the net realized difference by `realizedEffect`.
 */
function fxText(
  language: DemoLanguage,
  kind: TradeActionContext["kind"],
  fx: TradeActionContext["fx"],
) {
  if (!fx) return "";
  if ("rate" in fx) {
    const amount = `${demoAmount(fx.accountingGross)} ${fx.accountingCurrency}`;
    if (kind === "credit")
      return language === "zh"
        ? `按原发票入账汇率 ${fx.rate}（预览采用的汇率）折合本位币 ${amount}。`
        : ` At the original invoice's booked rate of ${fx.rate}, which the preview uses, this is ${amount} in the accounting currency.`;
    return language === "zh"
      ? `按记账日汇率 ${fx.rate} 折合本位币 ${amount}。`
      : ` At the accounting date's rate of ${fx.rate} this is ${amount} in the accounting currency.`;
  }
  const amount = `${demoAmount(fx.realized)} ${fx.accountingCurrency}`;
  if (fx.realizedEffect === "none")
    return language === "zh"
      ? "没有已实现汇兑损益。"
      : " There is no realized exchange difference.";
  if (language === "zh")
    return `已实现汇兑${fx.realizedEffect === "gain" ? "收益" : "损失"} ${amount}。`;
  return ` It realizes an exchange ${fx.realizedEffect} of ${amount}.`;
}

function unlistedText(language: DemoLanguage, context: TradeActionContext) {
  const rest = context.changeCount - context.changes.length;
  const lines = (context.creditLineCount ?? 0) - (context.creditLines?.length ?? 0);
  if (rest <= 0 && lines <= 0) return "";
  return language === "zh"
    ? `共 ${context.changeCount} 项变化${context.creditLineCount ? `、${context.creditLineCount} 行` : ""}，其余见页面表格。`
    : ` ${context.changeCount} changes${context.creditLineCount ? ` and ${context.creditLineCount} lines` : ""}; the rest are in the page's tables.`;
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：未结项记录尚待收付的金额；预付 / 预收先挂为未结项，贷项另开一个贷项未结项、冲抵后才减少原发票，冲抵与核销让两边同时减少，取消与反向把余额恢复或关闭。外币项目按入账汇率折算，结清时按当日汇率之差实现汇兑损益。",
  en: "Accounting principles: an open item records an amount still to be paid or received. An advance waits as an open item, a credit opens its own item that lowers the original invoice once applied, applying offsets two items at once, and a cancel or reversal closes or restores a balance. A foreign-currency item is booked at its rate and realizes an exchange gain or loss on the gap to the day's rate when it is settled.",
};

/**
 * AI-24 (D1079): the demo interpretation of one adjustment preview, leading with its kind and
 * amount, then how the balances move, any foreign-currency effect and the unlisted rows.
 */
export function demoTradeAction(context: TradeActionContext): Script {
  const body = (language: DemoLanguage) =>
    [
      headline(language, context),
      kindText(language, context),
      fxText(language, context.kind, context.fx),
      unlistedText(language, context),
    ].join("");
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这项调整预览的数字填进来，不是真实分析。${body("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with this adjustment preview's numbers filled in, not a real analysis.${body("en")}`,
      principles: principles.en,
    },
  };
}
