// FAMA-04 (D854 ⑦): the Accounts route needs only the cash flow class select wording. The class
// names repeat `ui/cash-flow-labels.ts` on purpose: one shared module would become a chunk shared
// with LedgerReports, growing the first screen's preload list. A web test keeps both in step.
const zh = {
  "cashFlow.class": "现金流量分类",
  "cashFlow.operating": "经营活动",
  "cashFlow.investing": "投资活动",
  "cashFlow.financing": "筹资活动",
  "cashFlow.default": "按报表分组默认",
} as const;
const en: Record<CashFlowClassKey, string> = {
  "cashFlow.class": "Cash flow class",
  "cashFlow.operating": "Operating activities",
  "cashFlow.investing": "Investing activities",
  "cashFlow.financing": "Financing activities",
  "cashFlow.default": "Default from report group",
};
export type CashFlowClassKey = keyof typeof zh;
export const isCashFlowClassKey = (key: string): key is CashFlowClassKey => key in zh;
export const cashFlowClassLabel = (language: "zh" | "en", key: CashFlowClassKey) =>
  (language === "zh" ? zh : en)[key];
