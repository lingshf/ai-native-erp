// FAMA-11 (D902, D913): wording of the indirect-method note. Only `cash-flow-indirect.tsx` imports
// this, so it stays in the LedgerReports chunk; `ui/cash-flow-labels.ts` is reached through
// `ledger-reports/types.ts`, which the management routes share.
const zh = {
  title: "补充资料：将净利润调节为经营活动现金流量",
  item: "项目",
  amount: "对现金的影响",
  netIncome: "净利润",
  nonOperatingPnl: "减：归入投资、筹资活动的损益",
  nonCashAdjustments: "加：不涉及现金的投资、筹资项目（如折旧）",
  increase: "增加",
  decrease: "减少",
  indirectOperating: "经营活动现金流量净额（间接法）",
  directOperating: "经营活动现金流量净额（直接法）",
  difference: "差额",
  preClosing: "按结账前口径",
  differenceHint: "有 {count} 张未分类凭证，拆分后差额应为 0。",
} as const;
const en: Record<keyof typeof zh, string> = {
  title: "Supplementary note: reconciling net income to operating cash flow",
  item: "Item",
  amount: "Effect on cash",
  netIncome: "Net income",
  nonOperatingPnl: "Less: gains and losses of investing and financing activities",
  nonCashAdjustments: "Add: non-cash investing and financing items (such as depreciation)",
  increase: "increase",
  decrease: "decrease",
  indirectOperating: "Net cash from operating activities (indirect method)",
  directOperating: "Net cash from operating activities (direct method)",
  difference: "Difference",
  preClosing: "On the pre-closing basis",
  differenceHint: "{count} unclassified vouchers; once they are split the difference should be 0.",
};
export type IndirectLabels = Readonly<Record<keyof typeof zh, string>>;
export const indirectLabels = (language: "zh" | "en"): IndirectLabels =>
  language === "zh" ? zh : en;
