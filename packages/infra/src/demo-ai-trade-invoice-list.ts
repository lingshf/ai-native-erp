import type { TradeInvoiceListContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Group = TradeInvoiceListContext["groups"][number];

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const groupsRoom: Record<DemoLanguage, number> = { zh: 860, en: 640 };

const overdueBuckets = ["overdue1_30", "overdue31_60", "overdue61_90", "overdue91Plus"] as const;
const bucketNames: Record<DemoLanguage, Record<(typeof overdueBuckets)[number], string>> = {
  zh: {
    overdue1_30: "逾期 1–30 天",
    overdue31_60: "逾期 31–60 天",
    overdue61_90: "逾期 61–90 天",
    overdue91Plus: "逾期 91 天以上",
  },
  en: {
    overdue1_30: "1–30 days overdue",
    overdue31_60: "31–60 days overdue",
    overdue61_90: "61–90 days overdue",
    overdue91Plus: "91+ days overdue",
  },
};
const sideNames = { zh: { AP: "应付", AR: "应收" }, en: { AP: "AP", AR: "AR" } } as const;

const invoices = (count: number) => (count === 1 ? `1 invoice` : `${count} invoices`);
const minor = (amount: string) => BigInt(amount.replace(".", ""));

/** The overdue bucket holding the most, or null when nothing is overdue; ties keep the earlier. */
function largestOverdue(group: Group) {
  let largest: (typeof overdueBuckets)[number] | null = null;
  for (const bucket of overdueBuckets)
    if (minor(group[bucket]) > (largest ? minor(group[largest]) : 0n)) largest = bucket;
  return largest;
}

function overdueText(language: DemoLanguage, group: Group) {
  const largest = largestOverdue(group);
  const over91 = minor(group.overdue91Plus) > 0n;
  if (language === "zh") {
    if (!largest) return "没有逾期";
    const most = `最大的逾期段是${bucketNames.zh[largest]} ${demoAmount(group[largest])}`;
    return `${most}，91 天以上${over91 ? `有 ${demoAmount(group.overdue91Plus)}` : "为 0"}`;
  }
  if (!largest) return "nothing overdue";
  const most = `most is ${bucketNames.en[largest]} (${demoAmount(group[largest])})`;
  return `${most}, 91+ days ${over91 ? demoAmount(group.overdue91Plus) : "is 0"}`;
}

/** One currency of one side: count and gross first, then the open balance and its overdue part. */
function groupText(language: DemoLanguage, group: Group) {
  const { side, currency, invoiceCount, cancelledCount } = group;
  const [gross, remaining] = [group.gross, group.remaining].map(demoAmount);
  if (language === "zh") {
    const cancelled = cancelledCount > 0 ? `，其中 ${cancelledCount} 张已冲销` : "";
    return `${sideNames.zh[side]} ${currency} ${invoiceCount} 张，含税合计 ${gross}${cancelled}；未结余额 ${remaining}，${overdueText("zh", group)}`;
  }
  const cancelled = cancelledCount > 0 ? `, ${cancelledCount} of them cancelled` : "";
  return `${sideNames.en[side]} ${currency}: ${invoices(invoiceCount)}, gross ${gross}${cancelled}; open ${remaining}, ${overdueText("en", group)}`;
}

function body(language: DemoLanguage, context: TradeInvoiceListContext) {
  const { invoiceCount, groups, filter } = context;
  if (language === "zh") {
    const party = filter.partyFiltered ? "已按往来单位筛选。" : "";
    if (invoiceCount === 0) return `${party}当前筛选下没有发票。`;
    const listed = demoFitted(
      groups.map((group) => groupText("zh", group)),
      groupsRoom.zh,
      "。",
      "zh",
    );
    return `${party}当前筛选下共 ${invoiceCount} 张发票，按方向与币种分别说明，不同币种不相加。${listed}。`;
  }
  const party = filter.partyFiltered ? " The list is filtered by a party." : "";
  if (invoiceCount === 0) return `${party} There are no invoices under the current filter.`;
  const listed = demoFitted(
    groups.map((group) => groupText("en", group)),
    groupsRoom.en,
    ". ",
    "en",
  );
  return `${party} ${invoices(invoiceCount)} under the current filter, by side and currency; currencies are never added together. ${listed}.`;
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：未结余额 = 发票金额减已收付与核销；逾期天数按营业日与到期日计算；账龄表按截止日回溯，本解读用当前未结余额。",
  en: "Accounting principles: the open balance = the invoice amount less what has been paid, received or applied; days overdue count from the due date to the business day; the ageing report looks back to a cutoff date, while this interpretation uses the current open balance.",
};

/**
 * AI-18 (D1021): the demo interpretation of the invoice list under its filter — invoice count and
 * each group's gross first, then the open balance, its largest overdue bucket and whether anything
 * is 91 or more days overdue; each currency on its own. Long lists keep what fits and name the rest (D999).
 */
export function demoTradeInvoiceList(context: TradeInvoiceListContext): Script {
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
