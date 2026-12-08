// Entry dictionary (REFAC-47, D1066): only the keys the sidebar and other routes use stay here;
// the rest is route-local in trade-reports/trade-report-text.ts.
// See design/tasks/REFAC-47-first-screen-label-split.md.
export const tradeReportZh = {
  "trpt.title": "往来未结项与账龄",
  "trpt.kind": "类型",
  "trpt.saved": "贸易期间准入已保存。",
} as const;
export const tradeReportEn: Record<keyof typeof tradeReportZh, string> = {
  "trpt.title": "Trade open items and ageing",
  "trpt.kind": "Kind",
  "trpt.saved": "Trade period admission saved.",
};
