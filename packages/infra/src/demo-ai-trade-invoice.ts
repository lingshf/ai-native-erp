import type { TradeInvoiceContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Line = TradeInvoiceContext["lines"][number];
type ActionKind = keyof TradeInvoiceContext["actions"];

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const linesRoom: Record<DemoLanguage, number> = { zh: 300, en: 260 };

const actionNames: Record<DemoLanguage, Record<ActionKind, string>> = {
  zh: { advance: "预付 / 预收", credit: "贷项", apply: "核销", cancel: "取消", reverse: "冲销" },
  en: {
    advance: "advance",
    credit: "credit",
    apply: "apply",
    cancel: "cancel",
    reverse: "reverse",
  },
};

/** Leads with the gross total and what is left, then the status sentence the task book words. */
function headline(language: DemoLanguage, context: TradeInvoiceContext) {
  const { side, totals, remaining, currency } = context;
  const [gross, left] = [totals.gross, remaining.gross].map(demoAmount);
  if (language === "zh")
    return `这张${side === "AR" ? "销售" : "采购"}发票价税合计 ${gross} ${currency}，还欠 ${left}；${statusText(language, context)}。`;
  return `This ${side === "AR" ? "sales" : "purchase"} invoice totals ${gross} ${currency} gross with ${left} still open; ${statusText(language, context)}.`;
}

function statusText(language: DemoLanguage, context: TradeInvoiceContext) {
  const { status, dueDate, overdueDays } = context;
  if (language === "zh") {
    if (status === "settled") return "已全部结清";
    if (status === "cancelled") return "已冲销 / 取消，不再有余额";
    if (overdueDays) return `已于 ${dueDate} 到期，逾期 ${overdueDays} 天`;
    return dueDate === context.businessDay
      ? `到期日 ${dueDate}，今天到期`
      : `到期日 ${dueDate}，尚未逾期`;
  }
  if (status === "settled") return "it is fully settled";
  if (status === "cancelled") return "it has been reversed or cancelled and has no balance left";
  if (overdueDays) return `it fell due on ${dueDate} and is ${overdueDays} days overdue`;
  return dueDate === context.businessDay
    ? `it is due today, ${dueDate}`
    : `it is due on ${dueDate} and not overdue yet`;
}

/** Payments with their cash and cash discount, then each adjustment kind the invoice had. */
function movementsText(language: DemoLanguage, context: TradeInvoiceContext) {
  const { count, cash, discount } = context.settlements;
  const kinds = (Object.keys(context.actions) as ActionKind[]).filter(
    (kind) => context.actions[kind].count > 0,
  );
  const actions = kinds.map((kind) => {
    const { count: times, gross } = context.actions[kind];
    return language === "zh"
      ? `${actionNames.zh[kind]} ${times} 笔 ${demoAmount(gross)}`
      : `${actionNames.en[kind]} ${times}× ${demoAmount(gross)}`;
  });
  if (language === "zh")
    return [
      count > 0
        ? `已收付款 ${count} 笔，实收付 ${demoAmount(cash)}，现金折扣 ${demoAmount(discount)}。`
        : "",
      actions.length > 0 ? `调整：${actions.join("，")}。` : "",
    ].join("");
  return [
    count > 0
      ? ` Payments: ${count}, ${demoAmount(cash)} in cash, ${demoAmount(discount)} cash discount.`
      : "",
    actions.length > 0 ? ` Adjustments: ${actions.join(", ")}.` : "",
  ].join("");
}

function lineItem(language: DemoLanguage, line: Line) {
  const [quantity, price, gross] = [line.quantity, line.unitPrice, line.gross].map(demoAmount);
  if (language === "zh") return `第 ${line.lineNo} 行 ${quantity} × ${price}，含税 ${gross}`;
  return `line ${line.lineNo} ${quantity} × ${price}, gross ${gross}`;
}

/** The listed lines that fit and the lines not sent. */
function linesText(language: DemoLanguage, context: TradeInvoiceContext) {
  const { lines, lineCount, omittedLines } = context;
  const items = lines.map((line) => lineItem(language, line));
  const listed = demoFitted(items, linesRoom[language], language === "zh" ? "；" : "; ", language);
  if (language === "zh")
    return `共 ${lineCount} 行：${listed}。${omittedLines > 0 ? `另有 ${omittedLines} 行见页面表格。` : ""}`;
  return ` ${lineCount} lines: ${listed}.${omittedLines > 0 ? ` ${omittedLines} more lines are in the page's table.` : ""}`;
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：发票过账确认应收 / 应付，收付款与核销只冲减未结项，不再确认收入或费用；贷项生成独立的贷项未结项，核销后才冲减原发票余额。",
  en: "Accounting principles: posting the invoice recognises the receivable or payable; payments and applications only reduce the open item and recognise no further revenue or expense. A credit creates its own credit open item and reduces the original invoice's balance only once applied.",
};

/**
 * AI-21 (D1038): the demo interpretation of one posted invoice, leading with its gross total, what
 * is left and its status, then its payments, adjustments and first lines; long lists keep what
 * fits and name the rest (D999).
 */
export function demoTradeInvoice(context: TradeInvoiceContext): Script {
  const body = (language: DemoLanguage) =>
    `${headline(language, context)}${movementsText(language, context)}${linesText(language, context)}`;
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这张发票的数字填进来，不是真实分析。${body("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with this invoice's numbers filled in, not a real analysis. ${body("en")}`,
      principles: principles.en,
    },
  };
}
