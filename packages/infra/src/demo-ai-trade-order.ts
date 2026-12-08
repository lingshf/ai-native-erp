import type { TradeOrderContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Line = TradeOrderContext["lines"][number];

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const linesRoom: Record<DemoLanguage, number> = { zh: 360, en: 300 };

const statusNames: Record<TradeOrderContext["invoicing"], Record<DemoLanguage, string>> = {
  none: { zh: "尚未开票", en: "not invoiced yet" },
  partial: { zh: "部分开票", en: "partly invoiced" },
  full: { zh: "已全部开票", en: "fully invoiced" },
};

function lineItem(language: DemoLanguage, line: Line) {
  const left = demoAmount(line.remaining);
  if (language === "zh") return `第 ${line.lineNo} 行未开票 ${left}`;
  return `line ${line.lineNo} has ${left} to invoice`;
}

function headerText(language: DemoLanguage, context: TradeOrderContext) {
  const { side, totals, currency, invoicing, lineCount, priceIncludesTax } = context;
  const gross = `${demoAmount(totals.gross)} ${currency}`;
  const status = statusNames[invoicing][language];
  if (language === "zh") {
    const kind = side === "sales" ? "销售订单" : "采购订单";
    const price = priceIncludesTax ? "单价含税" : "单价不含税";
    return `这是一张${kind}，共 ${lineCount} 行，${price}，含税合计 ${gross}，${status}。`;
  }
  const kind = side === "sales" ? "a sales order" : "a purchase order";
  const price = priceIncludesTax ? "prices include tax" : "prices exclude tax";
  return ` This is ${kind} of ${lineCount} lines, ${price}, gross ${gross}, ${status}.`;
}

/** Each listed line's uninvoiced quantity, credit notes, and the lines left on the page. */
function linesText(language: DemoLanguage, context: TradeOrderContext) {
  const items = context.lines.map((line) => lineItem(language, line));
  const separator = language === "zh" ? "；" : "; ";
  const listed = demoFitted(items, linesRoom[language], separator, language);
  const credited = context.lines.some((line) => line.creditedQuantity !== "0");
  const { omittedLines } = context;
  if (language === "zh")
    return [
      `${listed}。`,
      credited ? "有行开票后又开了贷项，已开票数量已扣除贷项。" : "",
      omittedLines > 0 ? `另有 ${omittedLines} 行见页面表格。` : "",
    ].join("");
  return [
    ` ${listed.charAt(0).toUpperCase()}${listed.slice(1)}.`,
    credited ? " Some lines were credited after invoicing; invoiced quantities are net of it." : "",
    omittedLines > 0 ? ` ${omittedLines} more lines are on the page.` : "",
  ].join("");
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：订单本身不过账，开票时才确认应收 / 应付与收入 / 存货；部分开票时只确认已开票的部分，其余仍是订单承诺；含税价包含增值税，不含税价加税额才是应收付金额。",
  en: "Accounting principles: an order itself posts nothing; receivables or payables and revenue or stock are recognised when it is invoiced; partial invoicing recognises only the invoiced part, the rest stays an order commitment; a tax-inclusive price already contains VAT, a net price plus tax is the amount due.",
};

/**
 * AI-16 (D1008): the demo interpretation of one order, quoting its side, gross total, invoicing
 * status and each listed line's uninvoiced quantity; long lists keep what fits (D999).
 */
export function demoTradeOrder(context: TradeOrderContext): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这张订单的数字填进来，不是真实分析。${headerText("zh", context)}${linesText("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with this order's numbers filled in, not a real analysis.${headerText("en", context)}${linesText("en", context)}`,
      principles: principles.en,
    },
  };
}
