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
  "cashFlow.indirect": "补充资料：将净利润调节为经营活动现金流量",
  "cashFlow.item": "项目",
  "cashFlow.amount": "对现金的影响",
  "cashFlow.netIncome": "净利润",
  "cashFlow.nonOperatingPnl": "减：归入投资、筹资活动的损益",
  "cashFlow.nonCashAdjustments": "加：不涉及现金的投资、筹资项目（如折旧）",
  "cashFlow.increase": "增加",
  "cashFlow.decrease": "减少",
  "cashFlow.indirectOperating": "经营活动现金流量净额（间接法）",
  "cashFlow.directOperating": "经营活动现金流量净额（直接法）",
  "cashFlow.difference": "差额",
  "cashFlow.preClosing": "按结账前口径",
  "cashFlow.differenceHint": "有 {count} 张未分类凭证，拆分后差额应为 0。",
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
  "cashFlow.indirect": "Supplementary note: reconciling net income to operating cash flow",
  "cashFlow.item": "Item",
  "cashFlow.amount": "Effect on cash",
  "cashFlow.netIncome": "Net income",
  "cashFlow.nonOperatingPnl": "Less: gains and losses of investing and financing activities",
  "cashFlow.nonCashAdjustments":
    "Add: non-cash investing and financing items (such as depreciation)",
  "cashFlow.increase": "increase",
  "cashFlow.decrease": "decrease",
  "cashFlow.indirectOperating": "Net cash from operating activities (indirect method)",
  "cashFlow.directOperating": "Net cash from operating activities (direct method)",
  "cashFlow.difference": "Difference",
  "cashFlow.preClosing": "On the pre-closing basis",
  "cashFlow.differenceHint":
    "{count} unclassified vouchers; once they are split the difference should be 0.",
};
export type CashFlowKey = keyof typeof zh;
export const isCashFlowKey = (key: string): key is CashFlowKey => key in zh;
export const cashFlowLabel = (language: "zh" | "en", key: CashFlowKey) =>
  (language === "zh" ? zh : en)[key];
