import type { ShellKey } from "./shell-text.ts";

export type NavItem = {
  to: string;
  label: ShellKey;
  /** Active only on an exact match. */
  end?: true;
  /** Carries the snapshot-report query string when one is open, else the company. */
  reportSearch?: true;
};

/** A titled group is announced as a named group; the untitled first group is not. */
export type NavGroup = { heading: { id: string; label: ShellKey } | null; links: NavItem[] };

// One line per sidebar link, in display order.
export const navigation: readonly NavGroup[] = [
  {
    heading: null,
    links: [
      { to: "/", label: "shell.overview", end: true },
      { to: "/migration", label: "migration.title" },
    ],
  },
  {
    heading: { id: "nav-group-master", label: "master.group" },
    links: [
      { to: "/companies", label: "shell.companies" },
      { to: "/accounts", label: "master.title" },
      { to: "/dimensions", label: "dim.title" },
      { to: "/trade", label: "trade.title" },
      { to: "/fx-rates", label: "shell.fxRates" },
    ],
  },
  {
    heading: { id: "nav-group-posting", label: "shell.nav.posting" },
    links: [
      { to: "/journals", label: "journal.title" },
      { to: "/events", label: "business.title" },
    ],
  },
  {
    heading: { id: "nav-group-trade", label: "shell.nav.trade" },
    links: [
      { to: "/trade-quotes", label: "shell.tradeQuotes" },
      { to: "/trade-orders", label: "shell.tradeOrders" },
      { to: "/trade-invoices", label: "tinv.title" },
      { to: "/trade-settlements", label: "tset.title" },
      { to: "/trade-adjustments", label: "tadj.title" },
      { to: "/inventory", label: "shell.inventory" },
      { to: "/inventory-costing", label: "shell.inventoryCosting" },
      { to: "/inventory-write-down", label: "shell.inventoryWriteDown" },
      { to: "/trade-reports", label: "trpt.title" },
      { to: "/cash-forecast", label: "shell.cashForecast" },
    ],
  },
  {
    heading: { id: "nav-group-ledger", label: "shell.nav.ledger" },
    links: [
      { to: "/ledger-reports", label: "ledger.title" },
      { to: "/ledger", label: "ledger.detail" },
      { to: "/tax-settlements", label: "shell.taxSettlements" },
      { to: "/fx-revaluations", label: "shell.fxRevaluations" },
      { to: "/period-close", label: "close.title" },
      { to: "/bank-reconciliation", label: "shell.bankReconciliation" },
      { to: "/bank-statements", label: "shell.bankStatements" },
      { to: "/bad-debt-allowance", label: "shell.badDebt" },
      { to: "/profit-appropriation", label: "shell.profitAppropriation" },
      { to: "/deferred-tax", label: "shell.deferredTax" },
      { to: "/equity-method", label: "shell.equityMethod" },
      { to: "/consolidation-elimination", label: "shell.consolidationElimination" },
      { to: "/lease-liability", label: "shell.leaseLiability" },
      { to: "/debt-investment", label: "shell.debtInvestment" },
      { to: "/fvoci-debt", label: "shell.fvociDebt" },
      { to: "/fair-value-investment", label: "shell.fairValueInvestment" },
      { to: "/expected-credit-loss", label: "shell.expectedCreditLoss" },
      { to: "/bond-payable", label: "shell.bondPayable" },
      { to: "/fixed-asset-depreciation", label: "shell.fixedAssetDepreciation" },
      { to: "/revenue-recognition", label: "shell.revenueRecognition" },
      { to: "/intangible-assets", label: "shell.intangibleAssets" },
      { to: "/earnings-per-share", label: "shell.earningsPerShare" },
      { to: "/provisions", label: "shell.provisions" },
      { to: "/borrowing-costs", label: "shell.borrowingCosts" },
      { to: "/government-grants", label: "shell.governmentGrants" },
      { to: "/investment-property", label: "shell.investmentProperty" },
      { to: "/asset-group-impairment", label: "shell.assetGroupImpairment" },
      { to: "/costing-postings", label: "shell.costingPostings" },
    ],
  },
  {
    heading: { id: "nav-group-reports", label: "reports.group" },
    links: [{ to: "/reports/trial", label: "reports.trial", reportSearch: true }],
  },
  {
    heading: { id: "nav-group-management", label: "shell.nav.management" },
    links: [
      { to: "/management/cvp", label: "shell.cvp" },
      { to: "/management/budget", label: "shell.budget" },
      { to: "/management/segments", label: "shell.segments" },
      { to: "/management/variance", label: "shell.variance" },
      { to: "/management/flexible-budget", label: "shell.flexibleBudget" },
      { to: "/management/capital-budgeting", label: "shell.capitalBudgeting" },
      { to: "/management/activity-costing", label: "shell.activityCosting" },
      { to: "/management/process-costing", label: "shell.processCosting" },
      { to: "/management/job-costing", label: "shell.jobCosting" },
      { to: "/management/special-order", label: "shell.specialOrder" },
      { to: "/management/make-or-buy", label: "shell.makeOrBuy" },
      { to: "/management/keep-or-drop", label: "shell.keepOrDrop" },
      { to: "/management/product-mix", label: "shell.productMix" },
      { to: "/management/investment-center", label: "shell.investmentCenter" },
      { to: "/management/transfer-pricing", label: "shell.transferPricing" },
      { to: "/management/variable-costing", label: "shell.variableCosting" },
      { to: "/management/support-allocation", label: "shell.supportAllocation" },
      { to: "/management/joint-products", label: "shell.jointProducts" },
      { to: "/management/cash-budget", label: "shell.cashBudget" },
      { to: "/management/economic-order-quantity", label: "shell.economicOrderQuantity" },
      { to: "/management/high-low", label: "shell.highLow" },
      { to: "/management/sales-mix", label: "shell.salesMix" },
      { to: "/management/cost-of-capital", label: "shell.costOfCapital" },
    ],
  },
];
