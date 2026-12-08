import type { TradeOrderListContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Group = TradeOrderListContext["groups"][number];
type Status = "none" | "partial" | "full";

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const groupsRoom: Record<DemoLanguage, number> = { zh: 760, en: 560 };

const statuses = ["none", "partial", "full"] as const;
const statusNames: Record<DemoLanguage, Record<Status, string>> = {
  zh: { none: "未开票", partial: "部分开票", full: "全部开票" },
  en: { none: "not invoiced", partial: "partly invoiced", full: "fully invoiced" },
};
const sideNames = { zh: { AP: "采购", AR: "销售" }, en: { AP: "AP", AR: "AR" } } as const;

const orders = (count: number) => (count === 1 ? "1 order" : `${count} orders`);
const isZero = (amount: string) => /^-?[0.]+$/.test(amount);

function statusText(language: DemoLanguage, group: Group, status: Status) {
  const count = group[`${status}Count`];
  const gross = demoAmount(group[`${status}Gross`]);
  const name = statusNames[language][status];
  return language === "zh" ? `${name} ${count} 张 ${gross}` : `${name} ${count} (${gross})`;
}

/** Whether anything is still to invoice: the not-invoiced and partly invoiced gross above 0. */
function openText(language: DemoLanguage, group: Group) {
  const open = !isZero(group.noneGross) || !isZero(group.partialGross);
  if (language === "zh") return open ? "仍有未开完票的金额" : "已全部开票";
  return open ? "some is still to invoice" : "all invoiced";
}

/** One currency of one side: count and gross first, then the three invoicing statuses. */
function groupText(language: DemoLanguage, group: Group) {
  const { side, currency, orderCount } = group;
  const split = statuses
    .map((status) => statusText(language, group, status))
    .join(language === "zh" ? "，" : ", ");
  const gross = demoAmount(group.gross);
  if (language === "zh")
    return `${sideNames.zh[side]} ${currency} ${orderCount} 张，价税合计 ${gross}；其中${split}，${openText("zh", group)}`;
  return `${sideNames.en[side]} ${currency}: ${orders(orderCount)}, gross ${gross}; ${split}; ${openText("en", group)}`;
}

function filterNote(language: DemoLanguage, filter: TradeOrderListContext["filter"]) {
  const party = filter.partyFiltered;
  const status = filter.invoicing;
  if (language === "zh")
    return `${party ? "已按往来单位筛选。" : ""}${status ? `只看${statusNames.zh[status]}的订单。` : ""}`;
  const partyNote = party ? " The list is filtered by a party." : "";
  return `${partyNote}${status ? ` Only ${statusNames.en[status]} orders are shown.` : ""}`;
}

function body(language: DemoLanguage, context: TradeOrderListContext) {
  const { orderCount, groups, filter } = context;
  const note = filterNote(language, filter);
  const lines = groups.map((group) => groupText(language, group));
  if (language === "zh") {
    if (orderCount === 0) return `${note}当前筛选下没有订单。`;
    const listed = demoFitted(lines, groupsRoom.zh, "。", "zh");
    return `${note}当前筛选下共 ${orderCount} 张订单，按方向与币种分别说明，不同币种不相加。${listed}。`;
  }
  if (orderCount === 0) return `${note} There are no orders under the current filter.`;
  const listed = demoFitted(lines, groupsRoom.en, ". ", "en");
  return `${note} ${orders(orderCount)} under the current filter, by side and currency; currencies are never added together. ${listed}.`;
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：订单不记账，开票后才形成应收应付；开票状态按订单行已开票数量（已扣贷项）判定；未开票金额是尚未确认的收入或成本。",
  en: "Accounting principles: orders are not posted, receivables and payables arise only when invoiced; the invoicing status follows each order line's invoiced quantity, net of credits; the not-invoiced amount is revenue or cost not yet recognised.",
};

/**
 * AI-19 (D1026): the demo interpretation of the order list under its filter — order count and each
 * group's gross first, then the three invoicing statuses and whether anything is still to invoice;
 * each currency on its own. Long lists keep what fits and name the rest (D999).
 */
export function demoTradeOrderList(context: TradeOrderListContext): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把当前列表的汇总数字填进来，不是真实分析。${body("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with the current list's totals filled in, not a real analysis.${body("en", context)}`,
      principles: principles.en,
    },
  };
}
