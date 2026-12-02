import type { InsightCategory } from "@erp/core/contracts/insights";
import type { Language } from "../ui/index.ts";

const zh = {
  heading: "需要关注",
  loading: "正在查找需要关注的事项…",
  empty: "目前没有需要关注的事项",
  error: "暂时无法读取需要关注的事项。",
  retry: "重试",
  ask: "问 AI",
  count: (count: number) => `${count} 项`,
  due: (date: string) => `到期 ${date}`,
  categories: {
    overdueReceivables: "逾期应收",
    overduePayables: "逾期应付",
    journalDrafts: "未过账的凭证草稿",
    eventQueue: "待转凭证的业务事件",
    closeBlockers: "结账阻塞项",
    zeroCostStock: "零成本的库存商品",
    fxExposure: "外币净敞口",
  } satisfies Record<InsightCategory, string>,
};
const en: typeof zh = {
  heading: "Needs attention",
  loading: "Looking for items that need attention…",
  empty: "Nothing needs attention right now",
  error: "The items that need attention could not be read.",
  retry: "Retry",
  ask: "Ask AI",
  count: (count: number) => `${count} ${count === 1 ? "item" : "items"}`,
  due: (date: string) => `due ${date}`,
  categories: {
    overdueReceivables: "Overdue receivables",
    overduePayables: "Overdue payables",
    journalDrafts: "Journal drafts not posted",
    eventQueue: "Business events awaiting journals",
    closeBlockers: "Close blockers",
    zeroCostStock: "Stock products at zero cost",
    fxExposure: "Net foreign-currency exposure",
  },
};

/** AI-05 (D839): the home card's words; the categories follow the contract's list. */
export const insightsText = (language: Language) => (language === "zh" ? zh : en);
