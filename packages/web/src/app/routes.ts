import type { ComponentType } from "react";
import type { Preferences } from "../ui/index.ts";
import * as Page from "./lazy-pages.ts";

/** Which of the workspace's values a page receives, by name. */
export type PageRoute =
  | { path: string; page: ComponentType<{ preferences: Preferences }>; props: "preferences" }
  | { path: string; page: ComponentType; props: "none" };

// One line per lazily loaded route, in sidebar order. "/" (Overview) and "*" stay in WorkspaceRoutes.
export const pageRoutes: readonly PageRoute[] = [
  { path: "/migration", page: Page.Migration, props: "preferences" },
  { path: "/companies", page: Page.Companies, props: "preferences" },
  { path: "/accounts", page: Page.Accounts, props: "preferences" },
  { path: "/dimensions", page: Page.Dimensions, props: "preferences" },
  { path: "/trade", page: Page.TradeMaster, props: "preferences" },
  { path: "/fx-rates", page: Page.FxRates, props: "preferences" },
  { path: "/journals", page: Page.Journals, props: "preferences" },
  { path: "/events", page: Page.BusinessEvents, props: "preferences" },
  { path: "/trade-quotes", page: Page.TradeQuotes, props: "preferences" },
  { path: "/trade-orders", page: Page.TradeOrders, props: "preferences" },
  { path: "/trade-invoices", page: Page.TradeInvoices, props: "preferences" },
  { path: "/trade-settlements", page: Page.TradeSettlements, props: "preferences" },
  { path: "/trade-adjustments", page: Page.TradeAdjustments, props: "preferences" },
  { path: "/inventory", page: Page.Inventory, props: "preferences" },
  { path: "/inventory-costing", page: Page.InventoryCosting, props: "preferences" },
  { path: "/inventory-write-down", page: Page.InventoryWriteDown, props: "preferences" },
  { path: "/trade-reports", page: Page.TradeReports, props: "preferences" },
  { path: "/ledger-reports", page: Page.LedgerReports, props: "preferences" },
  { path: "/ledger", page: Page.LedgerReports, props: "preferences" },
  { path: "/tax-settlements", page: Page.TaxSettlement, props: "preferences" },
  { path: "/fx-revaluations", page: Page.FxRevaluations, props: "preferences" },
  { path: "/period-close", page: Page.PeriodClose, props: "preferences" },
  { path: "/bank-reconciliation", page: Page.BankReconciliation, props: "preferences" },
  { path: "/bad-debt-allowance", page: Page.BadDebtAllowance, props: "preferences" },
  { path: "/reports", page: Page.ReportIndex, props: "none" },
  { path: "/reports/*", page: Page.Reports, props: "preferences" },
  { path: "/management/cvp", page: Page.Cvp, props: "preferences" },
  { path: "/management/budget", page: Page.Budget, props: "preferences" },
  { path: "/management/segments", page: Page.Segments, props: "preferences" },
  { path: "/management/variance", page: Page.Variance, props: "preferences" },
  { path: "/management/flexible-budget", page: Page.FlexibleBudget, props: "preferences" },
  { path: "/management/capital-budgeting", page: Page.CapitalBudgeting, props: "preferences" },
  { path: "/management/activity-costing", page: Page.ActivityCosting, props: "preferences" },
  { path: "/management/process-costing", page: Page.ProcessCosting, props: "preferences" },
  { path: "/management/special-order", page: Page.SpecialOrder, props: "preferences" },
  { path: "/management/make-or-buy", page: Page.MakeOrBuy, props: "preferences" },
  { path: "/management/keep-or-drop", page: Page.KeepOrDrop, props: "preferences" },
];
