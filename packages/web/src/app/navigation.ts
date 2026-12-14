import type { ShellKey } from "./shell-text.ts";

export type NavItem = {
  to: string;
  label: ShellKey;
  /** Active only on an exact match. */
  end?: true;
  /** Carries the snapshot-report query string when one is open, else the company. */
  reportSearch?: true;
};

/** A titled block of links, announced as a group named by its heading. */
export type NavSection = { heading: ShellKey; links: NavItem[] };

/**
 * A sidebar group (NAV-01, D1199): the untitled first group holds the home page; a titled group
 * lists its links directly or under subheadings (sections).
 */
export type NavGroup =
  | { heading: null; links: NavItem[] }
  | NavSection
  | { heading: ShellKey; sections: NavSection[] };

/** The element id of a heading; its group is labelled by it. */
export const headingId = (heading: ShellKey) => `nav-${heading}`;

// Grouped by what the user is doing, one line per link, in display order (task book §1, §2).
export const navigation: readonly NavGroup[] = [
  { heading: null, links: [{ to: "/", label: "shell.overview", end: true }] },
  {
    heading: "shell.nav.daily",
    links: [
      { to: "/journals", label: "journal.title" },
      { to: "/events", label: "business.title" },
      { to: "/bank-statements", label: "shell.bankStatements" },
      { to: "/bank-reconciliation", label: "shell.bankReconciliation" },
    ],
  },
  {
    heading: "shell.nav.purchasing",
    links: [
      { to: "/trade-quotes", label: "shell.tradeQuotes" },
      { to: "/trade-orders", label: "shell.tradeOrders" },
      { to: "/trade-invoices", label: "tinv.title" },
      { to: "/trade-settlements", label: "tset.title" },
      { to: "/trade-adjustments", label: "tadj.title" },
      { to: "/inventory", label: "shell.inventory" },
    ],
  },
  {
    heading: "shell.nav.periodEnd",
    links: [
      { to: "/fx-revaluations", label: "shell.fxRevaluations" },
      { to: "/tax-settlements", label: "shell.taxSettlements" },
      { to: "/costing-postings", label: "shell.costingPostings" },
      // The last step of the period stays last.
      { to: "/period-close", label: "close.title" },
    ],
  },
  {
    heading: "shell.nav.reports",
    links: [
      { to: "/reports/trial", label: "reports.trial", reportSearch: true },
      { to: "/ledger-reports", label: "ledger.title" },
      { to: "/ledger", label: "ledger.detail" },
      { to: "/trade-reports", label: "trpt.title" },
      { to: "/cash-forecast", label: "shell.cashForecast" },
    ],
  },
  {
    heading: "shell.nav.topics",
    sections: [
      {
        heading: "shell.nav.assets",
        links: [
          { to: "/fixed-asset-depreciation", label: "shell.fixedAssetDepreciation" },
          { to: "/intangible-assets", label: "shell.intangibleAssets" },
          { to: "/investment-property", label: "shell.investmentProperty" },
          { to: "/asset-group-impairment", label: "shell.assetGroupImpairment" },
          { to: "/inventory-costing", label: "shell.inventoryCosting" },
          { to: "/inventory-write-down", label: "shell.inventoryWriteDown" },
          { to: "/borrowing-costs", label: "shell.borrowingCosts" },
          { to: "/government-grants", label: "shell.governmentGrants" },
        ],
      },
      {
        heading: "shell.nav.instruments",
        links: [
          { to: "/debt-investment", label: "shell.debtInvestment" },
          { to: "/fvoci-debt", label: "shell.fvociDebt" },
          { to: "/fair-value-investment", label: "shell.fairValueInvestment" },
          { to: "/expected-credit-loss", label: "shell.expectedCreditLoss" },
          { to: "/bond-payable", label: "shell.bondPayable" },
          { to: "/equity-method", label: "shell.equityMethod" },
          { to: "/consolidation-elimination", label: "shell.consolidationElimination" },
        ],
      },
      {
        heading: "shell.nav.liabilities",
        links: [
          { to: "/lease-liability", label: "shell.leaseLiability" },
          { to: "/provisions", label: "shell.provisions" },
          { to: "/profit-appropriation", label: "shell.profitAppropriation" },
          { to: "/earnings-per-share", label: "shell.earningsPerShare" },
        ],
      },
      {
        heading: "shell.nav.revenueTax",
        links: [
          { to: "/revenue-recognition", label: "shell.revenueRecognition" },
          { to: "/deferred-tax", label: "shell.deferredTax" },
          { to: "/bad-debt-allowance", label: "shell.badDebt" },
        ],
      },
    ],
  },
  {
    heading: "shell.nav.management",
    sections: [
      {
        heading: "shell.nav.costing",
        links: [
          { to: "/management/activity-costing", label: "shell.activityCosting" },
          { to: "/management/process-costing", label: "shell.processCosting" },
          { to: "/management/job-costing", label: "shell.jobCosting" },
          { to: "/management/support-allocation", label: "shell.supportAllocation" },
          { to: "/management/joint-products", label: "shell.jointProducts" },
          { to: "/management/variable-costing", label: "shell.variableCosting" },
          { to: "/management/variance", label: "shell.variance" },
          { to: "/management/high-low", label: "shell.highLow" },
        ],
      },
      {
        heading: "shell.nav.budgeting",
        links: [
          { to: "/management/budget", label: "shell.budget" },
          { to: "/management/flexible-budget", label: "shell.flexibleBudget" },
          { to: "/management/cash-budget", label: "shell.cashBudget" },
          { to: "/management/capital-budgeting", label: "shell.capitalBudgeting" },
          { to: "/management/cost-of-capital", label: "shell.costOfCapital" },
          { to: "/management/economic-order-quantity", label: "shell.economicOrderQuantity" },
        ],
      },
      {
        heading: "shell.nav.decisions",
        links: [
          { to: "/management/cvp", label: "shell.cvp" },
          { to: "/management/sales-mix", label: "shell.salesMix" },
          { to: "/management/special-order", label: "shell.specialOrder" },
          { to: "/management/make-or-buy", label: "shell.makeOrBuy" },
          { to: "/management/keep-or-drop", label: "shell.keepOrDrop" },
          { to: "/management/product-mix", label: "shell.productMix" },
        ],
      },
      {
        heading: "shell.nav.performance",
        links: [
          { to: "/management/segments", label: "shell.segments" },
          { to: "/management/investment-center", label: "shell.investmentCenter" },
          { to: "/management/transfer-pricing", label: "shell.transferPricing" },
        ],
      },
    ],
  },
  {
    heading: "shell.nav.setup",
    links: [
      { to: "/companies", label: "shell.companies" },
      { to: "/accounts", label: "master.title" },
      { to: "/dimensions", label: "dim.title" },
      { to: "/trade", label: "trade.title" },
      { to: "/fx-rates", label: "shell.fxRates" },
      { to: "/migration", label: "migration.title" },
    ],
  },
];
