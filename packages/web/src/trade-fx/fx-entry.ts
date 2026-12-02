// FX-08b (D830): the FX entry chunk. Imported only by fx-lazy.tsx, so a page that stays in the
// accounting currency never downloads the copy, the rate line, the currency list or the summaries.
export { fxLabel } from "../ui/trade-fx-labels.ts";
export {
  accountingMoney,
  InvoiceFxSummary,
  lineAccountingGross,
  rateLine,
} from "../trade-invoices/invoice-fx-summary.tsx";
export { RealizedKpi } from "./realized-kpi.tsx";
export { fetchCurrencyPage } from "./currency-pages.ts";
export { CurrencyPickerExtras } from "./currency-picker-extras.tsx";
export { FxProblemBar, FxProblemText } from "./fx-problem-text.tsx";
export { CurrencyChangeDialog } from "../trade-settlements/currency-change-dialog.tsx";
export { SettlementFxSummary } from "../trade-settlements/settlement-fx-summary.tsx";
export { AdvanceFxSummary } from "../trade-adjustments/advance-fx-summary.tsx";
