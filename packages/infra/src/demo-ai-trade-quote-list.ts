import type { TradeQuoteListContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Group = TradeQuoteListContext["groups"][number];
type Status = "open" | "expired" | "converted";

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const groupsRoom: Record<DemoLanguage, number> = { zh: 700, en: 520 };

const statuses = ["open", "expired", "converted"] as const;
const statusNames: Record<DemoLanguage, Record<Status, string>> = {
  zh: { open: "有效", expired: "已过期", converted: "已转订单" },
  en: { open: "open", expired: "expired", converted: "converted to orders" },
};

const quotes = (count: number) => (count === 1 ? "1 quote" : `${count} quotes`);

function statusText(language: DemoLanguage, group: Group, status: Status) {
  const count = group[`${status}Count`];
  const gross = demoAmount(group[`${status}Gross`]);
  const name = statusNames[language][status];
  return language === "zh" ? `${name} ${count} 张 ${gross}` : `${name} ${count} (${gross})`;
}

/** One currency: count and gross first, then the three statuses; open gross may still close. */
function groupText(language: DemoLanguage, group: Group) {
  const { currency, quoteCount } = group;
  const split = statuses
    .map((status) => statusText(language, group, status))
    .join(language === "zh" ? "，" : ", ");
  const gross = demoAmount(group.gross);
  const open = demoAmount(group.openGross);
  if (language === "zh")
    return `${currency} ${quoteCount} 张，价税合计 ${gross}；其中${split}；还可能成交的是有效报价的 ${open}`;
  return `${currency}: ${quotes(quoteCount)}, gross ${gross}; ${split}; the open ${open} may still close`;
}

function body(language: DemoLanguage, context: TradeQuoteListContext) {
  const { quoteCount, groups, businessDay } = context;
  const lines = groups.map((group) => groupText(language, group));
  if (language === "zh") {
    if (quoteCount === 0) return `截至营业日 ${businessDay}，目前没有报价。`;
    const listed = demoFitted(lines, groupsRoom.zh, "。", "zh");
    return `截至营业日 ${businessDay}（状态按这一天判定），共 ${quoteCount} 张报价，按币种分别说明，不同币种不相加。${listed}。`;
  }
  if (quoteCount === 0) return ` As of business day ${businessDay} there are no quotes yet.`;
  const listed = demoFitted(lines, groupsRoom.en, ". ", "en");
  return ` As of business day ${businessDay} (statuses are dated by it), ${quotes(quoteCount)} by currency; currencies are never added together. ${listed}.`;
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：报价不记账，转成订单后也不记账，开票后才形成应收；有效期最后一天仍有效，过期后不能再转订单；转换率 = 已转订单张数 / 报价张数，是销售漏斗的一环。",
  en: "Accounting principles: a quote is not posted, nor is the order it becomes; a receivable arises only when invoiced. A quote is still open on its last valid day and can no longer be converted once expired. The conversion rate = quotes converted / all quotes, one step of the sales funnel.",
};

/**
 * AI-20 (D1032): the demo interpretation of the whole quote list — quote count and each currency's
 * gross first, then the open, expired and converted counts and amounts on the business day; each
 * currency on its own. Long lists keep what fits and name the rest (D999).
 */
export function demoTradeQuoteList(context: TradeQuoteListContext): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把报价列表的汇总数字填进来，不是真实分析。${body("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with the quote list's totals filled in, not a real analysis.${body("en", context)}`,
      principles: principles.en,
    },
  };
}
