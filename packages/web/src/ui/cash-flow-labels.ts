// FAMA-04 (D843, D854): cash flow wording. Only the ledger reports route imports this, so the
// first screen stays unchanged; Accounts has its own `accounts/cash-flow-class-labels.ts`.
const zh = {
  "ledger.cash-flow": "现金流量表",
  "ledger.check.cashFlow": "三类净额 + 未分类现金 = 现金增加，且无未分类凭证",
  "cashFlow.operating": "经营活动",
  "cashFlow.investing": "投资活动",
  "cashFlow.financing": "筹资活动",
  "cashFlow.class": "现金流量分类",
  "cashFlow.inflow": "流入",
  "cashFlow.outflow": "流出",
  "cashFlow.net": "净额",
  "cashFlow.opening": "期初现金",
  "cashFlow.closing": "期末现金",
  "cashFlow.change": "现金净增加",
  "cashFlow.unclassified": "未能分类的凭证",
  "cashFlow.unclassifiedNone": "所有含现金的凭证都已分类。",
  "cashFlow.reason": "凭证同时含多类业务，请拆成单类凭证",
  "cashFlow.sourceRef": "单号",
  "cashFlow.date": "日期",
  "cashFlow.cashNet": "现金净额",
  "cashFlow.listed": "仅列出前 100 张；合计含全部未分类凭证",
  "cashFlow.scope":
    "直接法：只在凭证归属无歧义时自动分类。凭证的非现金行跨多类业务，且现金两边都有、或现金与非现金行在同一边时，现金无法明确归入某一类活动；这类凭证不猜，列在下方。",
} as const;
const en: Record<CashFlowKey, string> = {
  "ledger.cash-flow": "Cash flow statement",
  "ledger.check.cashFlow":
    "Class nets + unclassified cash = cash increase, with no unclassified vouchers",
  "cashFlow.operating": "Operating activities",
  "cashFlow.investing": "Investing activities",
  "cashFlow.financing": "Financing activities",
  "cashFlow.class": "Cash flow class",
  "cashFlow.inflow": "Inflow",
  "cashFlow.outflow": "Outflow",
  "cashFlow.net": "Net",
  "cashFlow.opening": "Opening cash",
  "cashFlow.closing": "Closing cash",
  "cashFlow.change": "Net increase in cash",
  "cashFlow.unclassified": "Unclassified vouchers",
  "cashFlow.unclassifiedNone": "Every voucher that touches cash is classified.",
  "cashFlow.reason":
    "The voucher mixes several kinds of business; split it into single-class vouchers",
  "cashFlow.sourceRef": "Number",
  "cashFlow.date": "Date",
  "cashFlow.cashNet": "Cash net",
  "cashFlow.listed": "Only the first 100 are listed; the totals cover every unclassified voucher",
  "cashFlow.scope":
    "Direct method: vouchers are classified only when unambiguous. When a voucher's non-cash lines span several classes and it has cash on both sides, or cash on the same side as a non-cash line, its cash cannot be assigned to one activity; such a voucher is not guessed and is listed below.",
};
export type CashFlowKey = keyof typeof zh;
export const isCashFlowKey = (key: string): key is CashFlowKey => key in zh;
export const cashFlowLabel = (language: "zh" | "en", key: CashFlowKey) =>
  (language === "zh" ? zh : en)[key];
