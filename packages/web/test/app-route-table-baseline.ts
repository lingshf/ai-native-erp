// APP-ROUTES-01 (D988): the shell at 6368215, as literals copied from packages/web/src/App.tsx —
// the sidebar from lines 270–340 and the routes from lines 360–676 — never read from src/app/*.
// A page added later appends its literals here, marked with its task.
import type { LabelKey } from "../src/ui/index.ts";

/** [route path, path visited, module (relative to this file), export, prop names] at 6368215. */
export const routes = [
  ["/companies", "/companies", "../src/companies/Companies.tsx", "Companies", "preferences"],
  ["/management/cvp", "/management/cvp", "../src/management/Cvp.tsx", "Cvp", "preferences"],
  [
    "/management/budget",
    "/management/budget",
    "../src/management/Budget.tsx",
    "Budget",
    "preferences",
  ],
  [
    "/management/segments",
    "/management/segments",
    "../src/management/Segments.tsx",
    "Segments",
    "preferences",
  ],
  [
    "/management/variance",
    "/management/variance",
    "../src/management/Variance.tsx",
    "Variance",
    "preferences",
  ],
  [
    "/management/flexible-budget",
    "/management/flexible-budget",
    "../src/management/FlexibleBudget.tsx",
    "FlexibleBudget",
    "preferences",
  ],
  [
    "/management/capital-budgeting",
    "/management/capital-budgeting",
    "../src/management/CapitalBudgeting.tsx",
    "CapitalBudgeting",
    "preferences",
  ],
  [
    "/management/activity-costing",
    "/management/activity-costing",
    "../src/management/ActivityCosting.tsx",
    "ActivityCosting",
    "preferences",
  ],
  [
    "/management/process-costing",
    "/management/process-costing",
    "../src/management/ProcessCosting.tsx",
    "ProcessCosting",
    "preferences",
  ],
  // FAMA-29 (D1031): appended after 113f447.
  [
    "/management/job-costing",
    "/management/job-costing",
    "../src/management/JobCosting.tsx",
    "default",
    "preferences",
  ],
  [
    "/management/special-order",
    "/management/special-order",
    "../src/management/SpecialOrder.tsx",
    "default",
    "preferences",
  ],
  [
    "/management/make-or-buy",
    "/management/make-or-buy",
    "../src/management/MakeOrBuy.tsx",
    "default",
    "preferences",
  ],
  [
    "/management/keep-or-drop",
    "/management/keep-or-drop",
    "../src/management/KeepOrDrop.tsx",
    "default",
    "preferences",
  ],
  // FAMA-24 (D993): appended after 6368215, the first page added through the route table.
  [
    "/management/product-mix",
    "/management/product-mix",
    "../src/management/ProductMix.tsx",
    "default",
    "preferences",
  ],
  // FAMA-25 (D994): appended after 6368215.
  [
    "/profit-appropriation",
    "/profit-appropriation",
    "../src/equity/ProfitAppropriation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-28 (D1025): appended after 2e77926.
  ["/deferred-tax", "/deferred-tax", "../src/income-tax/DeferredTax.tsx", "default", "preferences"],
  // FAMA-30 (D1042): appended after deferred-tax.
  [
    "/equity-method",
    "/equity-method",
    "../src/long-term-investment/EquityMethod.tsx",
    "default",
    "preferences",
  ],
  // FAMA-31 (D1046): appended after equity-method.
  [
    "/consolidation-elimination",
    "/consolidation-elimination",
    "../src/consolidation/ConsolidationElimination.tsx",
    "default",
    "preferences",
  ],
  // FAMA-32 (D1047): appended after consolidation-elimination.
  [
    "/lease-liability",
    "/lease-liability",
    "../src/lease/LeaseLiability.tsx",
    "default",
    "preferences",
  ],
  // FAMA-33 (D1055): appended after lease-liability.
  [
    "/debt-investment",
    "/debt-investment",
    "../src/financial-instruments/DebtInvestment.tsx",
    "default",
    "preferences",
  ],
  // FAMA-34 (D1059): appended after debt-investment.
  [
    "/fvoci-debt",
    "/fvoci-debt",
    "../src/financial-instruments/FvociDebt.tsx",
    "default",
    "preferences",
  ],
  // FAMA-35 (D1068): appended after fvoci-debt.
  [
    "/fair-value-investment",
    "/fair-value-investment",
    "../src/financial-instruments/FairValueInvestment.tsx",
    "default",
    "preferences",
  ],
  // FAMA-36 (D1070): appended after fair-value-investment.
  [
    "/expected-credit-loss",
    "/expected-credit-loss",
    "../src/financial-instruments/ExpectedCreditLoss.tsx",
    "default",
    "preferences",
  ],
  // FAMA-37 (D1077): appended after expected-credit-loss.
  [
    "/bond-payable",
    "/bond-payable",
    "../src/financial-instruments/BondPayable.tsx",
    "default",
    "preferences",
  ],
  // FAMA-38 (D1086): appended after bond-payable.
  [
    "/fixed-asset-depreciation",
    "/fixed-asset-depreciation",
    "../src/fixed-assets/FixedAssetDepreciation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-41 (D1103): appended after fixed-asset-depreciation.
  [
    "/revenue-recognition",
    "/revenue-recognition",
    "../src/revenue/RevenueRecognition.tsx",
    "default",
    "preferences",
  ],
  // FAMA-43 (D1129): appended after revenue-recognition.
  [
    "/intangible-assets",
    "/intangible-assets",
    "../src/intangible/IntangibleAssets.tsx",
    "default",
    "preferences",
  ],
  // FAMA-46 (D1135): appended after intangible-assets.
  [
    "/earnings-per-share",
    "/earnings-per-share",
    "../src/earnings/EarningsPerShare.tsx",
    "default",
    "preferences",
  ],
  // FAMA-48 (D1141): appended after earnings-per-share.
  ["/provisions", "/provisions", "../src/provisions/Provisions.tsx", "default", "preferences"],
  // FAMA-26 (D1007): appended after 6368215.
  [
    "/management/investment-center",
    "/management/investment-center",
    "../src/management/InvestmentCenter.tsx",
    "default",
    "preferences",
  ],
  // FAMA-27 (D1017): appended after 6368215.
  [
    "/management/transfer-pricing",
    "/management/transfer-pricing",
    "../src/management/TransferPricing.tsx",
    "default",
    "preferences",
  ],
  // FAMA-39 (D1090): appended after transfer-pricing.
  [
    "/management/variable-costing",
    "/management/variable-costing",
    "../src/management/VariableCosting.tsx",
    "default",
    "preferences",
  ],
  // FAMA-42 (D1120): appended after variable-costing.
  [
    "/management/support-allocation",
    "/management/support-allocation",
    "../src/management/SupportAllocation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-44 (D1130): appended after support-allocation.
  [
    "/management/joint-products",
    "/management/joint-products",
    "../src/management/JointProducts.tsx",
    "default",
    "preferences",
  ],
  // FAMA-47 (D1136): appended after joint-products.
  [
    "/management/cash-budget",
    "/management/cash-budget",
    "../src/management/CashBudget.tsx",
    "default",
    "preferences",
  ],
  // FAMA-49 (D1142): appended after cash-budget.
  [
    "/management/economic-order-quantity",
    "/management/economic-order-quantity",
    "../src/management/EconomicOrderQuantity.tsx",
    "default",
    "preferences",
  ],
  // FAMA-50 (D1149): appended after economic-order-quantity.
  [
    "/borrowing-costs",
    "/borrowing-costs",
    "../src/borrowing-costs/BorrowingCosts.tsx",
    "default",
    "preferences",
  ],
  // FAMA-51 (D1166): appended after borrowing-costs.
  [
    "/management/high-low",
    "/management/high-low",
    "../src/high-low/HighLow.tsx",
    "default",
    "preferences",
  ],
  // FAMA-53 (D1174): appended after high-low.
  [
    "/management/sales-mix",
    "/management/sales-mix",
    "../src/sales-mix/SalesMix.tsx",
    "default",
    "preferences",
  ],
  // FAMA-52 (D1173): appended after sales-mix.
  [
    "/government-grants",
    "/government-grants",
    "../src/government-grant/GovernmentGrant.tsx",
    "default",
    "preferences",
  ],
  // FAMA-54 (D1183): appended after government-grants.
  [
    "/investment-property",
    "/investment-property",
    "../src/investment-property/InvestmentProperty.tsx",
    "default",
    "preferences",
  ],
  // FAMA-55 (D1192): appended after investment-property.
  [
    "/asset-group-impairment",
    "/asset-group-impairment",
    "../src/asset-group-impairment/AssetGroupImpairment.tsx",
    "default",
    "preferences",
  ],
  // FAMA-56 (D1195): appended after asset-group-impairment.
  [
    "/management/cost-of-capital",
    "/management/cost-of-capital",
    "../src/cost-of-capital/CostOfCapital.tsx",
    "default",
    "preferences",
  ],
  // GL-COST-01 (D1049): appended after transfer-pricing.
  [
    "/costing-postings/*",
    "/costing-postings",
    "../src/CostingPostings.tsx",
    "default",
    "preferences",
  ],
  // FG27-A (D1185): appended after costing-postings.
  [
    "/cash-forecast",
    "/cash-forecast",
    "../src/cash-forecast/CashForecast.tsx",
    "default",
    "preferences",
  ],
  [
    "/bank-reconciliation",
    "/bank-reconciliation",
    "../src/bank/BankReconciliation.tsx",
    "BankReconciliation",
    "preferences",
  ],
  [
    "/bad-debt-allowance",
    "/bad-debt-allowance",
    "../src/receivables/BadDebtAllowance.tsx",
    "default",
    "preferences",
  ],
  [
    "/inventory-costing",
    "/inventory-costing",
    "../src/inventory/InventoryCosting.tsx",
    "default",
    "preferences",
  ],
  [
    "/inventory-write-down",
    "/inventory-write-down",
    "../src/inventory/InventoryWriteDown.tsx",
    "default",
    "preferences",
  ],
  ["/migration", "/migration", "../src/Migration.tsx", "Migration", "preferences"],
  [
    "/trade-adjustments",
    "/trade-adjustments",
    "../src/TradeAdjustments.tsx",
    "TradeAdjustments",
    "preferences",
  ],
  ["/trade", "/trade", "../src/TradeMaster.tsx", "TradeMaster", "preferences"],
  ["/trade-reports", "/trade-reports", "../src/TradeReports.tsx", "TradeReports", "preferences"],
  ["/inventory", "/inventory", "../src/Inventory.tsx", "Inventory", "preferences"],
  ["/fx-rates", "/fx-rates", "../src/FxRates.tsx", "FxRates", "preferences"],
  [
    "/fx-revaluations",
    "/fx-revaluations",
    "../src/FxRevaluations.tsx",
    "FxRevaluations",
    "preferences",
  ],
  ["/trade-quotes", "/trade-quotes", "../src/TradeQuotes.tsx", "TradeQuotes", "preferences"],
  ["/trade-orders", "/trade-orders", "../src/TradeOrders.tsx", "TradeOrders", "preferences"],
  [
    "/trade-invoices",
    "/trade-invoices",
    "../src/TradeInvoices.tsx",
    "TradeInvoices",
    "preferences",
  ],
  [
    "/trade-settlements",
    "/trade-settlements",
    "../src/TradeSettlements.tsx",
    "TradeSettlements",
    "preferences",
  ],
  [
    "/tax-settlements",
    "/tax-settlements",
    "../src/TaxSettlement.tsx",
    "TaxSettlement",
    "preferences",
  ],
  ["/period-close", "/period-close", "../src/PeriodClose.tsx", "PeriodClose", "preferences"],
  [
    "/ledger-reports",
    "/ledger-reports",
    "../src/LedgerReports.tsx",
    "LedgerReports",
    "preferences",
  ],
  ["/ledger", "/ledger", "../src/LedgerReports.tsx", "LedgerReports", "preferences"],
  ["/events", "/events", "../src/BusinessEvents.tsx", "BusinessEvents", "preferences"],
  ["/dimensions", "/dimensions", "../src/Dimensions.tsx", "Dimensions", "preferences"],
  ["/journals", "/journals", "../src/Journals.tsx", "Journals", "preferences"],
  ["/accounts", "/accounts", "../src/Accounts.tsx", "Accounts", "preferences"],
  ["/reports", "/reports", "../src/Reports.tsx", "ReportIndex", ""],
  ["/reports/*", "/reports/trial", "../src/Reports.tsx", "Reports", "preferences"],
  // FG26-A (D1177): appended after reports.
  ["/bank-statements/*", "/bank-statements", "../src/BankStatements.tsx", "default", "preferences"],
] as const;

/** [group heading or null, link label, href without a company, NavLink `end`] at 6368215. */
export const sidebar: readonly (readonly [LabelKey | null, LabelKey, string, boolean])[] = [
  [null, "shell.overview", "/", true],
  [null, "migration.title", "/migration", false],
  ["master.group", "shell.companies", "/companies", false],
  ["master.group", "master.title", "/accounts", false],
  ["master.group", "dim.title", "/dimensions", false],
  ["master.group", "trade.title", "/trade", false],
  ["master.group", "shell.fxRates", "/fx-rates", false],
  ["shell.nav.posting", "journal.title", "/journals", false],
  ["shell.nav.posting", "business.title", "/events", false],
  ["shell.nav.trade", "shell.tradeQuotes", "/trade-quotes", false],
  ["shell.nav.trade", "shell.tradeOrders", "/trade-orders", false],
  ["shell.nav.trade", "tinv.title", "/trade-invoices", false],
  ["shell.nav.trade", "tset.title", "/trade-settlements", false],
  ["shell.nav.trade", "tadj.title", "/trade-adjustments", false],
  ["shell.nav.trade", "shell.inventory", "/inventory", false],
  ["shell.nav.trade", "shell.inventoryCosting", "/inventory-costing", false],
  ["shell.nav.trade", "shell.inventoryWriteDown", "/inventory-write-down", false],
  ["shell.nav.trade", "trpt.title", "/trade-reports", false],
  ["shell.nav.trade", "shell.cashForecast", "/cash-forecast", false],
  ["shell.nav.ledger", "ledger.title", "/ledger-reports", false],
  ["shell.nav.ledger", "ledger.detail", "/ledger", false],
  ["shell.nav.ledger", "shell.taxSettlements", "/tax-settlements", false],
  ["shell.nav.ledger", "shell.fxRevaluations", "/fx-revaluations", false],
  ["shell.nav.ledger", "close.title", "/period-close", false],
  ["shell.nav.ledger", "shell.bankReconciliation", "/bank-reconciliation", false],
  // FG26-A (D1177): after bank-reconciliation (task book §11).
  ["shell.nav.ledger", "shell.bankStatements", "/bank-statements", false],
  ["shell.nav.ledger", "shell.badDebt", "/bad-debt-allowance", false],
  // FAMA-25 (D994): appended after 6368215.
  ["shell.nav.ledger", "shell.profitAppropriation", "/profit-appropriation", false],
  // FAMA-28 (D1025): appended after 2e77926.
  ["shell.nav.ledger", "shell.deferredTax", "/deferred-tax", false],
  // FAMA-30 (D1042): appended after deferred-tax.
  ["shell.nav.ledger", "shell.equityMethod", "/equity-method", false],
  // FAMA-31 (D1046): appended after equity-method.
  ["shell.nav.ledger", "shell.consolidationElimination", "/consolidation-elimination", false],
  // FAMA-32 (D1047): appended after consolidation-elimination.
  ["shell.nav.ledger", "shell.leaseLiability", "/lease-liability", false],
  // FAMA-33 (D1055): appended after lease-liability.
  ["shell.nav.ledger", "shell.debtInvestment", "/debt-investment", false],
  ["shell.nav.ledger", "shell.fvociDebt", "/fvoci-debt", false],
  ["shell.nav.ledger", "shell.fairValueInvestment", "/fair-value-investment", false],
  ["shell.nav.ledger", "shell.expectedCreditLoss", "/expected-credit-loss", false],
  ["shell.nav.ledger", "shell.bondPayable", "/bond-payable", false],
  ["shell.nav.ledger", "shell.fixedAssetDepreciation", "/fixed-asset-depreciation", false],
  // FAMA-41 (D1103): appended after fixed-asset-depreciation.
  ["shell.nav.ledger", "shell.revenueRecognition", "/revenue-recognition", false],
  // FAMA-43 (D1129): appended after revenue-recognition.
  ["shell.nav.ledger", "shell.intangibleAssets", "/intangible-assets", false],
  // FAMA-46 (D1135): appended after intangible-assets.
  ["shell.nav.ledger", "shell.earningsPerShare", "/earnings-per-share", false],
  // FAMA-48 (D1141): appended after earnings-per-share.
  ["shell.nav.ledger", "shell.provisions", "/provisions", false],
  // FAMA-50 (D1149): appended after provisions.
  ["shell.nav.ledger", "shell.borrowingCosts", "/borrowing-costs", false],
  // FAMA-52 (D1173): after borrowing-costs.
  ["shell.nav.ledger", "shell.governmentGrants", "/government-grants", false],
  // FAMA-54 (D1183): after government-grants.
  ["shell.nav.ledger", "shell.investmentProperty", "/investment-property", false],
  // FAMA-55 (D1192): after investment-property.
  ["shell.nav.ledger", "shell.assetGroupImpairment", "/asset-group-impairment", false],
  // GL-COST-01 (D1049): appended after lease-liability.
  ["shell.nav.ledger", "shell.costingPostings", "/costing-postings", false],
  ["reports.group", "reports.trial", "/reports/trial", false],
  ["shell.nav.management", "shell.cvp", "/management/cvp", false],
  ["shell.nav.management", "shell.budget", "/management/budget", false],
  ["shell.nav.management", "shell.segments", "/management/segments", false],
  ["shell.nav.management", "shell.variance", "/management/variance", false],
  ["shell.nav.management", "shell.flexibleBudget", "/management/flexible-budget", false],
  ["shell.nav.management", "shell.capitalBudgeting", "/management/capital-budgeting", false],
  ["shell.nav.management", "shell.activityCosting", "/management/activity-costing", false],
  ["shell.nav.management", "shell.processCosting", "/management/process-costing", false],
  // FAMA-29 (D1031): appended after 113f447.
  ["shell.nav.management", "shell.jobCosting", "/management/job-costing", false],
  ["shell.nav.management", "shell.specialOrder", "/management/special-order", false],
  ["shell.nav.management", "shell.makeOrBuy", "/management/make-or-buy", false],
  ["shell.nav.management", "shell.keepOrDrop", "/management/keep-or-drop", false],
  // FAMA-24 (D993): appended after 6368215.
  ["shell.nav.management", "shell.productMix", "/management/product-mix", false],
  // FAMA-26 (D1007): appended after 6368215.
  ["shell.nav.management", "shell.investmentCenter", "/management/investment-center", false],
  // FAMA-27 (D1017): appended after 6368215.
  ["shell.nav.management", "shell.transferPricing", "/management/transfer-pricing", false],
  // FAMA-39 (D1090): appended after transfer-pricing.
  ["shell.nav.management", "shell.variableCosting", "/management/variable-costing", false],
  // FAMA-42 (D1120): appended after variable-costing.
  ["shell.nav.management", "shell.supportAllocation", "/management/support-allocation", false],
  // FAMA-44 (D1130): appended after support-allocation.
  ["shell.nav.management", "shell.jointProducts", "/management/joint-products", false],
  // FAMA-47 (D1136): appended after joint-products.
  ["shell.nav.management", "shell.cashBudget", "/management/cash-budget", false],
  // FAMA-49 (D1142): appended after cash-budget.
  [
    "shell.nav.management",
    "shell.economicOrderQuantity",
    "/management/economic-order-quantity",
    false,
  ],
  // FAMA-51 (D1166): appended after economic-order-quantity.
  ["shell.nav.management", "shell.highLow", "/management/high-low", false],
  // FAMA-53 (D1174): appended after high-low.
  ["shell.nav.management", "shell.salesMix", "/management/sales-mix", false],
  // FAMA-56 (D1195): appended after sales-mix.
  ["shell.nav.management", "shell.costOfCapital", "/management/cost-of-capital", false],
];
