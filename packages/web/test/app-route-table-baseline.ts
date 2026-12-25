// APP-ROUTES-01 (D988): the shell at 6368215, as literals copied from packages/web/src/App.tsx —
// the sidebar from lines 270–340 (regrouped by NAV-01a, D1199) and the routes from lines 360–676
// — never read from src/app/*. A page added later appends its literals here, marked with its task.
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
  // FAMA-87 (D1332): appended after capital-budgeting.
  [
    "/management/project-sensitivity",
    "/management/project-sensitivity",
    "../src/project-sensitivity/ProjectSensitivity.tsx",
    "default",
    "preferences",
  ],
  // FAMA-97 (D1362): appended after project-sensitivity.
  [
    "/management/unequal-life-projects",
    "/management/unequal-life-projects",
    "../src/unequal-life-projects/UnequalLifeProjects.tsx",
    "default",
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
  // FAMA-86 (D1331): appended after equity-method.
  [
    "/equity-method-transition",
    "/equity-method-transition",
    "../src/equity-method-transition/EquityMethodTransition.tsx",
    "default",
    "preferences",
  ],
  // FAMA-79 (D1315): appended after equity-method.
  [
    "/business-combination",
    "/business-combination",
    "../src/business-combination/BusinessCombination.tsx",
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
  // FAMA-88 (D1336): appended after lease-liability.
  [
    "/sale-leaseback",
    "/sale-leaseback",
    "../src/sale-leaseback/SaleLeaseback.tsx",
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
  // FAMA-82 (D1321): appended after fair-value-investment.
  [
    "/fair-value-measurement",
    "/fair-value-measurement",
    "../src/fair-value-measurement/FairValueMeasurement.tsx",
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
  // FAMA-90 (D1340): appended after revenue-recognition.
  [
    "/variable-consideration",
    "/variable-consideration",
    "../src/variable-consideration/VariableConsideration.tsx",
    "default",
    "preferences",
  ],
  // FAMA-92 (D1347): appended after variable-consideration.
  [
    "/customer-loyalty-points",
    "/customer-loyalty-points",
    "../src/customer-loyalty-points/CustomerLoyaltyPoints.tsx",
    "default",
    "preferences",
  ],
  // FAMA-94 (D1352): appended after customer-loyalty-points.
  [
    "/sales-with-right-of-return",
    "/sales-with-right-of-return",
    "../src/sales-with-right-of-return/SalesWithRightOfReturn.tsx",
    "default",
    "preferences",
  ],
  // FAMA-96 (D1361): appended after sales-with-right-of-return.
  [
    "/contract-costs",
    "/contract-costs",
    "../src/contract-costs/ContractCosts.tsx",
    "default",
    "preferences",
  ],
  // FAMA-98 (D1364): appended after unequal-life-projects.
  [
    "/significant-financing",
    "/significant-financing",
    "../src/significant-financing/SignificantFinancing.tsx",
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
  // FAMA-93 (D1348): appended after economic-order-quantity.
  [
    "/management/safety-stock",
    "/management/safety-stock",
    "../src/safety-stock/SafetyStock.tsx",
    "default",
    "preferences",
  ],
  // FAMA-95 (D1353): appended after safety-stock.
  [
    "/management/gradual-supply",
    "/management/gradual-supply",
    "../src/gradual-supply/GradualSupply.tsx",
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
  // FAMA-57 (D1213): appended after cost-of-capital.
  [
    "/management/economic-value-added",
    "/management/economic-value-added",
    "../src/economic-value-added/EconomicValueAdded.tsx",
    "default",
    "preferences",
  ],
  // FAMA-58 (D1217): appended after economic-value-added.
  [
    "/share-based-payment",
    "/share-based-payment",
    "../src/share-based-payment/ShareBasedPayment.tsx",
    "default",
    "preferences",
  ],
  // FAMA-84 (D1326): appended after share-based-payment.
  [
    "/defined-benefit-plan",
    "/defined-benefit-plan",
    "../src/defined-benefit-plan/DefinedBenefitPlan.tsx",
    "default",
    "preferences",
  ],
  // FAMA-59 (D1225): appended after share-based-payment.
  [
    "/debt-restructuring",
    "/debt-restructuring",
    "../src/debt-restructuring/DebtRestructuring.tsx",
    "default",
    "preferences",
  ],
  // FAMA-60 (D1232): appended after debt-restructuring.
  [
    "/management/credit-policy",
    "/management/credit-policy",
    "../src/credit-policy/CreditPolicy.tsx",
    "default",
    "preferences",
  ],
  // FAMA-61 (D1233): appended after credit-policy.
  [
    "/management/optimal-cash-balance",
    "/management/optimal-cash-balance",
    "../src/optimal-cash-balance/OptimalCashBalance.tsx",
    "default",
    "preferences",
  ],
  // FAMA-81 (D1319): appended after optimal-cash-balance.
  [
    "/management/short-term-financing",
    "/management/short-term-financing",
    "../src/short-term-financing/ShortTermFinancing.tsx",
    "default",
    "preferences",
  ],
  // FAMA-91 (D1341): after short-term-financing.
  [
    "/management/working-capital-financing",
    "/management/working-capital-financing",
    "../src/working-capital-financing/WorkingCapitalFinancing.tsx",
    "default",
    "preferences",
  ],
  // FAMA-65 (D1258): appended after optimal-cash-balance.
  [
    "/management/financial-leverage",
    "/management/financial-leverage",
    "../src/financial-leverage/FinancialLeverage.tsx",
    "default",
    "preferences",
  ],
  // FAMA-99 (D1365): appended after financial-leverage.
  [
    "/management/capital-structure",
    "/management/capital-structure",
    "../src/capital-structure/CapitalStructure.tsx",
    "default",
    "preferences",
  ],
  // FAMA-85 (D1327): appended after financial-leverage.
  [
    "/management/convertible-bond",
    "/management/convertible-bond",
    "../src/convertible-bond/ConvertibleBond.tsx",
    "default",
    "preferences",
  ],
  // FAMA-68 (D1265): appended after financial-leverage.
  [
    "/management/dividend-policy",
    "/management/dividend-policy",
    "../src/dividend-policy/DividendPolicy.tsx",
    "default",
    "preferences",
  ],
  // FAMA-70 (D1278): appended after dividend-policy.
  [
    "/management/funding-need-forecast",
    "/management/funding-need-forecast",
    "../src/funding-need-forecast/FundingNeedForecast.tsx",
    "default",
    "preferences",
  ],
  // FAMA-80 (D1316): appended after funding-need-forecast.
  [
    "/management/sustainable-growth",
    "/management/sustainable-growth",
    "../src/sustainable-growth/SustainableGrowth.tsx",
    "default",
    "preferences",
  ],
  // FAMA-89 (D1337): appended after sustainable-growth.
  [
    "/management/managerial-statement-analysis",
    "/management/managerial-statement-analysis",
    "../src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx",
    "default",
    "preferences",
  ],
  // FAMA-83 (D1322): appended after sustainable-growth.
  [
    "/management/portfolio-risk",
    "/management/portfolio-risk",
    "../src/portfolio-risk/PortfolioRisk.tsx",
    "default",
    "preferences",
  ],
  // FAMA-71 (D1285): appended after funding-need-forecast.
  [
    "/management/bond-valuation",
    "/management/bond-valuation",
    "../src/bond-valuation/BondValuation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-72 (D1290): appended after bond-valuation.
  [
    "/management/stock-valuation",
    "/management/stock-valuation",
    "../src/stock-valuation/StockValuation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-73 (D1299): appended after stock-valuation.
  [
    "/management/enterprise-valuation",
    "/management/enterprise-valuation",
    "../src/enterprise-valuation/EnterpriseValuation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-76 (D1310): appended after enterprise-valuation.
  [
    "/management/product-pricing",
    "/management/product-pricing",
    "../src/product-pricing/ProductPricing.tsx",
    "default",
    "preferences",
  ],
  // FAMA-62 (D1240): appended after optimal-cash-balance.
  [
    "/nonmonetary-exchange",
    "/nonmonetary-exchange",
    "../src/nonmonetary-exchange/NonmonetaryExchange.tsx",
    "default",
    "preferences",
  ],
  // FAMA-63 (D1251): appended after nonmonetary-exchange.
  [
    "/fx-statement-translation",
    "/fx-statement-translation",
    "../src/fx-statement-translation/FxStatementTranslation.tsx",
    "default",
    "preferences",
  ],
  // FAMA-64 (D1256): appended after fx-statement-translation.
  [
    "/held-for-sale",
    "/held-for-sale",
    "../src/held-for-sale/HeldForSale.tsx",
    "default",
    "preferences",
  ],
  // FAMA-66 (D1261): appended after held-for-sale.
  [
    "/subsequent-events",
    "/subsequent-events",
    "../src/subsequent-events/SubsequentEvents.tsx",
    "default",
    "preferences",
  ],
  // FAMA-67 (D1263): appended after subsequent-events.
  [
    "/error-correction",
    "/error-correction",
    "../src/error-correction/ErrorCorrection.tsx",
    "default",
    "preferences",
  ],
  // FAMA-69 (D1271): appended after error-correction.
  [
    "/accounting-policy-change",
    "/accounting-policy-change",
    "../src/accounting-policy-change/AccountingPolicyChange.tsx",
    "default",
    "preferences",
  ],
  // FAMA-75 (D1309): appended after accounting-policy-change.
  [
    "/lessor-lease",
    "/lessor-lease",
    "../src/lessor-lease/LessorLease.tsx",
    "default",
    "preferences",
  ],
  // FAMA-77 (D1311): appended after lessor-lease.
  [
    "/management/lease-or-buy",
    "/management/lease-or-buy",
    "../src/lease-or-buy/LeaseOrBuy.tsx",
    "default",
    "preferences",
  ],
  // FAMA-78 (D1312): appended after lease-or-buy.
  [
    "/management/option-valuation",
    "/management/option-valuation",
    "../src/option-valuation/OptionValuation.tsx",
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
  // FG32-A (D1197): appended after bank-statements.
  [
    "/deferral-schedules/*",
    "/deferral-schedules",
    "../src/DeferralSchedules.tsx",
    "default",
    "preferences",
  ],
] as const;

/** A sidebar heading, or null for the untitled first group or a group without subheadings. */
type Heading = LabelKey | null;

/**
 * [group heading, subheading, link label, href without a company, NavLink `end`], in display
 * order. NAV-01a (D1199) regrouped the links of 6368215 and later pages by task book §1 and §2;
 * labels, hrefs and `end` are unchanged. A page added later goes into the group §1 gives it.
 */
export const sidebar: readonly (readonly [Heading, Heading, LabelKey, string, boolean])[] = [
  [null, null, "shell.overview", "/", true],
  ["shell.nav.daily", null, "journal.title", "/journals", false],
  ["shell.nav.daily", null, "business.title", "/events", false],
  ["shell.nav.daily", null, "shell.bankStatements", "/bank-statements", false],
  ["shell.nav.daily", null, "shell.bankReconciliation", "/bank-reconciliation", false],
  ["shell.nav.purchasing", null, "shell.tradeQuotes", "/trade-quotes", false],
  ["shell.nav.purchasing", null, "shell.tradeOrders", "/trade-orders", false],
  ["shell.nav.purchasing", null, "tinv.title", "/trade-invoices", false],
  ["shell.nav.purchasing", null, "tset.title", "/trade-settlements", false],
  ["shell.nav.purchasing", null, "tadj.title", "/trade-adjustments", false],
  ["shell.nav.purchasing", null, "shell.inventory", "/inventory", false],
  ["shell.nav.periodEnd", null, "shell.fxRevaluations", "/fx-revaluations", false],
  ["shell.nav.periodEnd", null, "shell.taxSettlements", "/tax-settlements", false],
  ["shell.nav.periodEnd", null, "shell.costingPostings", "/costing-postings", false],
  // FG32-A (D1197, D1199): between costing postings and period close.
  ["shell.nav.periodEnd", null, "shell.deferralSchedules", "/deferral-schedules", false],
  ["shell.nav.periodEnd", null, "close.title", "/period-close", false],
  ["shell.nav.reports", null, "reports.trial", "/reports/trial", false],
  ["shell.nav.reports", null, "ledger.title", "/ledger-reports", false],
  ["shell.nav.reports", null, "ledger.detail", "/ledger", false],
  ["shell.nav.reports", null, "trpt.title", "/trade-reports", false],
  ["shell.nav.reports", null, "shell.cashForecast", "/cash-forecast", false],
  [
    "shell.nav.topics",
    "shell.nav.assets",
    "shell.fixedAssetDepreciation",
    "/fixed-asset-depreciation",
    false,
  ],
  ["shell.nav.topics", "shell.nav.assets", "shell.intangibleAssets", "/intangible-assets", false],
  [
    "shell.nav.topics",
    "shell.nav.assets",
    "shell.investmentProperty",
    "/investment-property",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.assets",
    "shell.assetGroupImpairment",
    "/asset-group-impairment",
    false,
  ],
  ["shell.nav.topics", "shell.nav.assets", "shell.inventoryCosting", "/inventory-costing", false],
  [
    "shell.nav.topics",
    "shell.nav.assets",
    "shell.inventoryWriteDown",
    "/inventory-write-down",
    false,
  ],
  ["shell.nav.topics", "shell.nav.assets", "shell.borrowingCosts", "/borrowing-costs", false],
  ["shell.nav.topics", "shell.nav.assets", "shell.governmentGrants", "/government-grants", false],
  [
    "shell.nav.topics",
    "shell.nav.assets",
    "shell.nonmonetaryExchange",
    "/nonmonetary-exchange",
    false,
  ],
  ["shell.nav.topics", "shell.nav.assets", "shell.heldForSale", "/held-for-sale", false],
  ["shell.nav.topics", "shell.nav.assets", "shell.lessorLease", "/lessor-lease", false],
  ["shell.nav.topics", "shell.nav.instruments", "shell.debtInvestment", "/debt-investment", false],
  ["shell.nav.topics", "shell.nav.instruments", "shell.fvociDebt", "/fvoci-debt", false],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.fairValueInvestment",
    "/fair-value-investment",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.fairValueMeasurement",
    "/fair-value-measurement",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.expectedCreditLoss",
    "/expected-credit-loss",
    false,
  ],
  ["shell.nav.topics", "shell.nav.instruments", "shell.bondPayable", "/bond-payable", false],
  ["shell.nav.topics", "shell.nav.instruments", "shell.equityMethod", "/equity-method", false],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.equityMethodTransition",
    "/equity-method-transition",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.businessCombination",
    "/business-combination",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.consolidationElimination",
    "/consolidation-elimination",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.instruments",
    "shell.fxStatementTranslation",
    "/fx-statement-translation",
    false,
  ],
  ["shell.nav.topics", "shell.nav.liabilities", "shell.leaseLiability", "/lease-liability", false],
  ["shell.nav.topics", "shell.nav.liabilities", "shell.saleLeaseback", "/sale-leaseback", false],
  ["shell.nav.topics", "shell.nav.liabilities", "shell.provisions", "/provisions", false],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.profitAppropriation",
    "/profit-appropriation",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.earningsPerShare",
    "/earnings-per-share",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.shareBasedPayment",
    "/share-based-payment",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.definedBenefitPlan",
    "/defined-benefit-plan",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.debtRestructuring",
    "/debt-restructuring",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.subsequentEvents",
    "/subsequent-events",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.errorCorrection",
    "/error-correction",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.liabilities",
    "shell.accountingPolicyChange",
    "/accounting-policy-change",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.revenueTax",
    "shell.revenueRecognition",
    "/revenue-recognition",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.revenueTax",
    "shell.variableConsideration",
    "/variable-consideration",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.revenueTax",
    "shell.customerLoyaltyPoints",
    "/customer-loyalty-points",
    false,
  ],
  [
    "shell.nav.topics",
    "shell.nav.revenueTax",
    "shell.salesWithRightOfReturn",
    "/sales-with-right-of-return",
    false,
  ],
  ["shell.nav.topics", "shell.nav.revenueTax", "shell.contractCosts", "/contract-costs", false],
  [
    "shell.nav.topics",
    "shell.nav.revenueTax",
    "shell.significantFinancing",
    "/significant-financing",
    false,
  ],
  ["shell.nav.topics", "shell.nav.revenueTax", "shell.deferredTax", "/deferred-tax", false],
  ["shell.nav.topics", "shell.nav.revenueTax", "shell.badDebt", "/bad-debt-allowance", false],
  [
    "shell.nav.management",
    "shell.nav.costing",
    "shell.activityCosting",
    "/management/activity-costing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.costing",
    "shell.processCosting",
    "/management/process-costing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.costing",
    "shell.jobCosting",
    "/management/job-costing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.costing",
    "shell.supportAllocation",
    "/management/support-allocation",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.costing",
    "shell.jointProducts",
    "/management/joint-products",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.costing",
    "shell.variableCosting",
    "/management/variable-costing",
    false,
  ],
  ["shell.nav.management", "shell.nav.costing", "shell.variance", "/management/variance", false],
  ["shell.nav.management", "shell.nav.costing", "shell.highLow", "/management/high-low", false],
  ["shell.nav.management", "shell.nav.budgeting", "shell.budget", "/management/budget", false],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.flexibleBudget",
    "/management/flexible-budget",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.cashBudget",
    "/management/cash-budget",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.capitalBudgeting",
    "/management/capital-budgeting",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.projectSensitivity",
    "/management/project-sensitivity",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.unequalLifeProjects",
    "/management/unequal-life-projects",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.costOfCapital",
    "/management/cost-of-capital",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.economicOrderQuantity",
    "/management/economic-order-quantity",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.safetyStock",
    "/management/safety-stock",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.gradualSupply",
    "/management/gradual-supply",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.creditPolicy",
    "/management/credit-policy",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.optimalCashBalance",
    "/management/optimal-cash-balance",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.shortTermFinancing",
    "/management/short-term-financing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.workingCapitalFinancing",
    "/management/working-capital-financing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.financialLeverage",
    "/management/financial-leverage",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.capitalStructure",
    "/management/capital-structure",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.convertibleBond",
    "/management/convertible-bond",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.dividendPolicy",
    "/management/dividend-policy",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.fundingNeedForecast",
    "/management/funding-need-forecast",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.sustainableGrowth",
    "/management/sustainable-growth",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.managerialStatementAnalysis",
    "/management/managerial-statement-analysis",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.portfolioRisk",
    "/management/portfolio-risk",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.bondValuation",
    "/management/bond-valuation",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.stockValuation",
    "/management/stock-valuation",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.enterpriseValuation",
    "/management/enterprise-valuation",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.leaseOrBuy",
    "/management/lease-or-buy",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.budgeting",
    "shell.optionValuation",
    "/management/option-valuation",
    false,
  ],
  ["shell.nav.management", "shell.nav.decisions", "shell.cvp", "/management/cvp", false],
  ["shell.nav.management", "shell.nav.decisions", "shell.salesMix", "/management/sales-mix", false],
  [
    "shell.nav.management",
    "shell.nav.decisions",
    "shell.specialOrder",
    "/management/special-order",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.decisions",
    "shell.makeOrBuy",
    "/management/make-or-buy",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.decisions",
    "shell.keepOrDrop",
    "/management/keep-or-drop",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.decisions",
    "shell.productMix",
    "/management/product-mix",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.decisions",
    "shell.productPricing",
    "/management/product-pricing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.performance",
    "shell.segments",
    "/management/segments",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.performance",
    "shell.investmentCenter",
    "/management/investment-center",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.performance",
    "shell.transferPricing",
    "/management/transfer-pricing",
    false,
  ],
  [
    "shell.nav.management",
    "shell.nav.performance",
    "shell.economicValueAdded",
    "/management/economic-value-added",
    false,
  ],
  ["shell.nav.setup", null, "shell.companies", "/companies", false],
  ["shell.nav.setup", null, "master.title", "/accounts", false],
  ["shell.nav.setup", null, "dim.title", "/dimensions", false],
  ["shell.nav.setup", null, "trade.title", "/trade", false],
  ["shell.nav.setup", null, "shell.fxRates", "/fx-rates", false],
  ["shell.nav.setup", null, "migration.title", "/migration", false],
];

/**
 * NAV-01a (D1199) task book §2 "不在菜单": a page reached from a menu page, never from the sidebar,
 * as [path, the menu href it is reached from, how]. Each row's link is proven by a page test.
 */
export const reachedFromMenu = [
  ["/reports", "/reports/trial", "redirects"],
  ["/reports/ledger/:code", "/reports/trial", "trial balance row link"],
  ["/costing-postings/new", "/costing-postings", "run list action"],
  ["/costing-postings/:runId", "/costing-postings", "run list row link"],
  ["/bank-statements/import", "/bank-statements", "statement list action"],
  ["/bank-statements/:id", "/bank-statements", "statement list row link"],
  ["/deferral-schedules/new", "/deferral-schedules", "schedule list action"],
  ["/deferral-schedules/:id", "/deferral-schedules", "schedule list row link"],
] as const;
