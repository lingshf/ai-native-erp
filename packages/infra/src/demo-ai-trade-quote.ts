import type { TradeQuoteContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Line = TradeQuoteContext["lines"][number];

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const linesRoom: Record<DemoLanguage, number> = { zh: 420, en: 330 };

/** Leads with the gross total, then the status sentence the task book words (D1012). */
function headline(language: DemoLanguage, context: TradeQuoteContext) {
  const { totals, currency } = context;
  const [gross, net, tax] = [totals.gross, totals.net, totals.tax].map(demoAmount);
  if (language === "zh")
    return `这张报价含税合计 ${gross} ${currency}（不含税 ${net}，税额 ${tax}），${statusText(language, context)}。`;
  return `This quote totals ${gross} ${currency} gross (net ${net}, tax ${tax}); ${statusText(language, context)}.`;
}

function statusText(language: DemoLanguage, context: TradeQuoteContext) {
  const { status, validUntil, daysToExpiry } = context;
  if (language === "zh") {
    if (status === "converted") return "已转成销售订单";
    if (status === "expired") return `已于 ${validUntil} 过期，不能再转订单，可另开新报价`;
    return daysToExpiry
      ? `有效期至 ${validUntil}，还有 ${daysToExpiry} 天`
      : `有效期至 ${validUntil}，今天到期`;
  }
  if (status === "converted") return "it has been converted to a sales order";
  if (status === "expired")
    return `it expired on ${validUntil} and can no longer be converted; open a new quote instead`;
  return daysToExpiry
    ? `it is valid until ${validUntil}, ${daysToExpiry} days left`
    : `it is valid until ${validUntil} and expires today`;
}

function lineItem(language: DemoLanguage, line: Line) {
  const [quantity, price, gross] = [line.quantity, line.unitPrice, line.gross].map(demoAmount);
  const discount = line.discountPercent === "0" ? "" : line.discountPercent;
  if (language === "zh")
    return `第 ${line.lineNo} 行 ${quantity} × ${price}${discount ? `，折扣 ${discount}%` : ""}，含税 ${gross}`;
  return `line ${line.lineNo} ${quantity} × ${price}${discount ? `, ${discount}% off` : ""}, gross ${gross}`;
}

/** The listed lines that fit, the lines not sent, and whether prices include tax. */
function linesText(language: DemoLanguage, context: TradeQuoteContext) {
  const { lines, lineCount, omittedLines, priceIncludesTax } = context;
  const items = lines.map((line) => lineItem(language, line));
  const listed = demoFitted(items, linesRoom[language], language === "zh" ? "；" : "; ", language);
  if (language === "zh")
    return [
      `共 ${lineCount} 行：${listed}。`,
      omittedLines > 0 ? `另有 ${omittedLines} 行见页面表格。` : "",
      priceIncludesTax ? "单价含税。" : "单价不含税。",
    ].join("");
  return [
    ` ${lineCount} lines: ${listed}.`,
    omittedLines > 0 ? ` ${omittedLines} more lines are in the page's table.` : "",
    priceIncludesTax ? " Unit prices include tax." : " Unit prices exclude tax.",
  ].join("");
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：报价不过账、不占库存，转成订单也不过账，开票时才确认应收与收入；含税价与不含税价——含税价 = 不含税价 + 税额，单价含税时税额从含税价中分出。",
  en: "Accounting principles: a quote posts nothing and reserves no stock, and converting it to an order posts nothing either; receivables and revenue are recognised only when invoiced. Tax-inclusive vs exclusive prices: gross = net + tax, and a tax-inclusive unit price has the tax carved out of it.",
};

/**
 * AI-17 (D1012): the demo interpretation of one sales quote, leading with its gross total and
 * status, then its first lines; long lists keep what fits and name the rest (D999).
 */
export function demoTradeQuote(context: TradeQuoteContext): Script {
  const body = (language: DemoLanguage) =>
    `${headline(language, context)}${linesText(language, context)}`;
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这张报价的数字填进来，不是真实分析。${body("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with this quote's numbers filled in, not a real analysis. ${body("en")}`,
      principles: principles.en,
    },
  };
}
