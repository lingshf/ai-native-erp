import type { ComponentType } from "react";
import type { Preferences } from "../ui/index.ts";
import * as Page from "./lazy-pages.ts";

export type PageRoute = readonly [path: string, page: ComponentType<{ preferences: Preferences }>];

// One line per lazily loaded page that takes the preferences, in sidebar order. "/reports"
// (ReportIndex takes none), "/" (Overview) and "*" stay in WorkspaceBody.
export const pageRoutes: readonly PageRoute[] = [
  ["/migration", Page.Migration],
  ["/companies", Page.Companies],
  ["/accounts", Page.Accounts],
  ["/dimensions", Page.Dimensions],
  ["/trade", Page.TradeMaster],
  ["/fx-rates", Page.FxRates],
  ["/journals", Page.Journals],
  ["/events", Page.BusinessEvents],
  ["/trade-quotes", Page.TradeQuotes],
  ["/trade-orders", Page.TradeOrders],
  ["/trade-invoices", Page.TradeInvoices],
  ["/trade-settlements", Page.TradeSettlements],
  ["/trade-adjustments", Page.TradeAdjustments],
  ["/inventory", Page.Inventory],
  ["/inventory-costing", Page.InventoryCosting],
  ["/inventory-write-down", Page.InventoryWriteDown],
  ["/trade-reports", Page.TradeReports],
  ["/ledger-reports", Page.LedgerReports],
  ["/ledger", Page.LedgerReports],
  ["/tax-settlements", Page.TaxSettlement],
  ["/fx-revaluations", Page.FxRevaluations],
  ["/period-close", Page.PeriodClose],
  ["/bank-reconciliation", Page.BankReconciliation],
  ["/bad-debt-allowance", Page.BadDebtAllowance],
  ["/reports/*", Page.Reports],
  ["/management/cvp", Page.Cvp],
  ["/management/budget", Page.Budget],
  ["/management/segments", Page.Segments],
  ["/management/variance", Page.Variance],
  ["/management/flexible-budget", Page.FlexibleBudget],
  ["/management/capital-budgeting", Page.CapitalBudgeting],
  ["/management/activity-costing", Page.ActivityCosting],
  ["/management/process-costing", Page.ProcessCosting],
  ["/management/job-costing", Page.JobCosting],
  ["/management/special-order", Page.SpecialOrder],
  ["/management/make-or-buy", Page.MakeOrBuy],
  ["/management/keep-or-drop", Page.KeepOrDrop],
  ["/management/product-mix", Page.ProductMix],
  ["/profit-appropriation", Page.ProfitAppropriation],
  ["/deferred-tax", Page.DeferredTax],
  ["/equity-method", Page.EquityMethod],
  ["/consolidation-elimination", Page.ConsolidationElimination],
  ["/management/investment-center", Page.InvestmentCenter],
  ["/management/transfer-pricing", Page.TransferPricing],
];
