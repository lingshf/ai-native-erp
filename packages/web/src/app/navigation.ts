import type { ShellKey } from "./shell-text.ts";

export type NavItem = {
  to: string;
  /** Defaults to "shell." + the last path segment in camelCase, e.g. "/bond-payable" → "shell.bondPayable". */
  label?: ShellKey;
  /** Active only on an exact match. */
  end?: true;
  /** Carries the snapshot-report query string when one is open, else the company. */
  reportSearch?: true;
};

/**
 * A sidebar group (NAV-01, D1199): the untitled first group holds the home page; a titled group is
 * announced by its heading and lists links, or subheadings that are groups themselves.
 */
export type NavGroup = { heading: ShellKey | null; links: (NavItem | NavGroup)[] };

/** The item's label key; most are derived from the path to keep the entry chunk small (D1199 ⑥). */
export const labelOf = ({ to, label }: NavItem) =>
  label ??
  (`shell.${to.replace(/.*\//, "").replace(/-(\w)/g, (_, c: string) => c.toUpperCase())}` as ShellKey);

// Grouped by what the user is doing, one line per link, in display order (task book §1, §2).
export const navigation: readonly NavGroup[] = [
  { heading: null, links: [{ to: "/", label: "shell.overview", end: true }] },
  {
    heading: "shell.nav.daily",
    links: [
      { to: "/journals", label: "journal.title" },
      { to: "/events", label: "business.title" },
      { to: "/bank-statements" },
      { to: "/bank-reconciliation" },
    ],
  },
  {
    heading: "shell.nav.purchasing",
    links: [
      { to: "/trade-quotes" },
      { to: "/trade-orders" },
      { to: "/trade-invoices", label: "tinv.title" },
      { to: "/trade-settlements", label: "tset.title" },
      { to: "/trade-adjustments", label: "tadj.title" },
      { to: "/inventory" },
    ],
  },
  {
    heading: "shell.nav.periodEnd",
    links: [
      { to: "/fx-revaluations" },
      { to: "/tax-settlements" },
      { to: "/costing-postings" },
      { to: "/deferral-schedules" },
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
      { to: "/cash-forecast" },
    ],
  },
  {
    heading: "shell.nav.topics",
    links: [
      {
        heading: "shell.nav.assets",
        links: [
          { to: "/fixed-asset-depreciation" },
          { to: "/intangible-assets" },
          { to: "/investment-property" },
          { to: "/asset-group-impairment" },
          { to: "/inventory-costing" },
          { to: "/inventory-write-down" },
          { to: "/borrowing-costs" },
          { to: "/government-grants" },
          { to: "/nonmonetary-exchange" },
          { to: "/held-for-sale" },
          { to: "/lessor-lease" },
        ],
      },
      {
        heading: "shell.nav.instruments",
        links: [
          { to: "/debt-investment" },
          { to: "/fvoci-debt" },
          { to: "/fair-value-investment" },
          { to: "/fair-value-measurement" },
          { to: "/expected-credit-loss" },
          { to: "/bond-payable" },
          { to: "/equity-method" },
          { to: "/equity-method-transition" },
          { to: "/business-combination" },
          { to: "/consolidation-elimination" },
          { to: "/fx-statement-translation" },
        ],
      },
      {
        heading: "shell.nav.liabilities",
        links: [
          { to: "/lease-liability" },
          { to: "/sale-leaseback" },
          { to: "/provisions" },
          { to: "/profit-appropriation" },
          { to: "/earnings-per-share" },
          { to: "/share-based-payment" },
          { to: "/defined-benefit-plan" },
          { to: "/debt-restructuring" },
          { to: "/subsequent-events" },
          { to: "/error-correction" },
          { to: "/accounting-policy-change" },
        ],
      },
      {
        heading: "shell.nav.revenueTax",
        links: [
          { to: "/revenue-recognition" },
          { to: "/variable-consideration" },
          { to: "/customer-loyalty-points" },
          { to: "/sales-with-right-of-return" },
          { to: "/contract-costs" },
          { to: "/significant-financing" },
          { to: "/deferred-tax" },
          { to: "/bad-debt-allowance", label: "shell.badDebt" },
        ],
      },
    ],
  },
  {
    heading: "shell.nav.management",
    links: [
      {
        heading: "shell.nav.costing",
        links: [
          { to: "/management/activity-costing" },
          { to: "/management/process-costing" },
          { to: "/management/job-costing" },
          { to: "/management/support-allocation" },
          { to: "/management/joint-products" },
          { to: "/management/variable-costing" },
          { to: "/management/variance" },
          { to: "/management/high-low" },
        ],
      },
      {
        heading: "shell.nav.budgeting",
        links: [
          { to: "/management/budget" },
          { to: "/management/flexible-budget" },
          { to: "/management/cash-budget" },
          { to: "/management/capital-budgeting" },
          { to: "/management/project-sensitivity" },
          { to: "/management/unequal-life-projects" },
          { to: "/management/cost-of-capital" },
          { to: "/management/economic-order-quantity" },
          { to: "/management/safety-stock" },
          { to: "/management/gradual-supply" },
          { to: "/management/credit-policy" },
          { to: "/management/optimal-cash-balance" },
          { to: "/management/short-term-financing" },
          { to: "/management/working-capital-financing" },
          { to: "/management/financial-leverage" },
          { to: "/management/capital-structure" },
          { to: "/management/convertible-bond" },
          { to: "/management/dividend-policy" },
          { to: "/management/funding-need-forecast" },
          { to: "/management/sustainable-growth" },
          { to: "/management/managerial-statement-analysis" },
          { to: "/management/portfolio-risk" },
          { to: "/management/bond-valuation" },
          { to: "/management/stock-valuation" },
          { to: "/management/enterprise-valuation" },
          { to: "/management/lease-or-buy" },
          { to: "/management/option-valuation" },
        ],
      },
      {
        heading: "shell.nav.decisions",
        links: [
          { to: "/management/cvp" },
          { to: "/management/sales-mix" },
          { to: "/management/special-order" },
          { to: "/management/make-or-buy" },
          { to: "/management/keep-or-drop" },
          { to: "/management/product-mix" },
          { to: "/management/product-pricing" },
        ],
      },
      {
        heading: "shell.nav.performance",
        links: [
          { to: "/management/segments" },
          { to: "/management/investment-center" },
          { to: "/management/transfer-pricing" },
          { to: "/management/economic-value-added" },
        ],
      },
    ],
  },
  {
    heading: "shell.nav.setup",
    links: [
      { to: "/companies" },
      { to: "/accounts", label: "master.title" },
      { to: "/dimensions", label: "dim.title" },
      { to: "/trade", label: "trade.title" },
      { to: "/fx-rates" },
      { to: "/migration", label: "migration.title" },
    ],
  },
];
