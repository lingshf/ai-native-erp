import { lazy } from "react";

// Lazily loaded pages, one per line; each keeps the export style of its module. The order follows
// the pre-split App.tsx, not the sidebar: it keeps the entry chunk's gzip size in budget (D997).
export const Migration = lazy(() =>
  import("../Migration.tsx").then((module) => ({ default: module.Migration })),
);
export const TradeReports = lazy(() =>
  import("../TradeReports.tsx").then((module) => ({ default: module.TradeReports })),
);
export const TradeAdjustments = lazy(() =>
  import("../TradeAdjustments.tsx").then((module) => ({ default: module.TradeAdjustments })),
);
export const TradeSettlements = lazy(() =>
  import("../TradeSettlements.tsx").then((module) => ({ default: module.TradeSettlements })),
);
export const TradeInvoices = lazy(() =>
  import("../TradeInvoices.tsx").then((module) => ({ default: module.TradeInvoices })),
);
export const TradeQuotes = lazy(() =>
  import("../TradeQuotes.tsx").then((module) => ({ default: module.TradeQuotes })),
);
export const Inventory = lazy(() =>
  import("../Inventory.tsx").then((module) => ({ default: module.Inventory })),
);
export const FxRates = lazy(() =>
  import("../FxRates.tsx").then((module) => ({ default: module.FxRates })),
);
export const FxRevaluations = lazy(() =>
  import("../FxRevaluations.tsx").then((module) => ({ default: module.FxRevaluations })),
);
export const TaxSettlement = lazy(() =>
  import("../TaxSettlement.tsx").then((module) => ({ default: module.TaxSettlement })),
);
export const TradeOrders = lazy(() =>
  import("../TradeOrders.tsx").then((module) => ({ default: module.TradeOrders })),
);
export const TradeMaster = lazy(() =>
  import("../TradeMaster.tsx").then((module) => ({ default: module.TradeMaster })),
);
export const Accounts = lazy(() =>
  import("../Accounts.tsx").then((module) => ({ default: module.Accounts })),
);
export const Dimensions = lazy(() =>
  import("../Dimensions.tsx").then((module) => ({ default: module.Dimensions })),
);
export const Journals = lazy(() =>
  import("../Journals.tsx").then((module) => ({ default: module.Journals })),
);
export const BusinessEvents = lazy(() =>
  import("../BusinessEvents.tsx").then((module) => ({ default: module.BusinessEvents })),
);
export const PeriodClose = lazy(() =>
  import("../PeriodClose.tsx").then((module) => ({ default: module.PeriodClose })),
);
export const Reports = lazy(() =>
  import("../Reports.tsx").then((module) => ({ default: module.Reports })),
);
export const ReportIndex = lazy(() =>
  import("../Reports.tsx").then((module) => ({ default: module.ReportIndex })),
);
export const LedgerReports = lazy(() =>
  import("../LedgerReports.tsx").then((module) => ({ default: module.LedgerReports })),
);
export const Companies = lazy(() =>
  import("../companies/Companies.tsx").then((module) => ({ default: module.Companies })),
);
export const Cvp = lazy(() =>
  import("../management/Cvp.tsx").then((module) => ({ default: module.Cvp })),
);
export const Budget = lazy(() =>
  import("../management/Budget.tsx").then((module) => ({ default: module.Budget })),
);
export const Segments = lazy(() =>
  import("../management/Segments.tsx").then((module) => ({ default: module.Segments })),
);
export const Variance = lazy(() =>
  import("../management/Variance.tsx").then((module) => ({ default: module.Variance })),
);
export const FlexibleBudget = lazy(() =>
  import("../management/FlexibleBudget.tsx").then((module) => ({ default: module.FlexibleBudget })),
);
export const CapitalBudgeting = lazy(() =>
  import("../management/CapitalBudgeting.tsx").then((module) => ({
    default: module.CapitalBudgeting,
  })),
);
export const ActivityCosting = lazy(() =>
  import("../management/ActivityCosting.tsx").then((module) => ({
    default: module.ActivityCosting,
  })),
);
export const ProcessCosting = lazy(() =>
  import("../management/ProcessCosting.tsx").then((module) => ({
    default: module.ProcessCosting,
  })),
);
export const SpecialOrder = lazy(() => import("../management/SpecialOrder.tsx"));
export const MakeOrBuy = lazy(() => import("../management/MakeOrBuy.tsx"));
export const BankReconciliation = lazy(() =>
  import("../bank/BankReconciliation.tsx").then((module) => ({
    default: module.BankReconciliation,
  })),
);
// FAMA-18: a default export keeps this registration within the first-screen budget.
export const BadDebtAllowance = lazy(() => import("../receivables/BadDebtAllowance.tsx"));
export const InventoryCosting = lazy(() => import("../inventory/InventoryCosting.tsx"));
export const InventoryWriteDown = lazy(() => import("../inventory/InventoryWriteDown.tsx"));
export const KeepOrDrop = lazy(() => import("../management/KeepOrDrop.tsx"));
export const ProductMix = lazy(() => import("../management/ProductMix.tsx"));
export const ProfitAppropriation = lazy(() => import("../equity/ProfitAppropriation.tsx"));
export const DeferredTax = lazy(() => import("../income-tax/DeferredTax.tsx"));
export const EquityMethod = lazy(() => import("../long-term-investment/EquityMethod.tsx"));
export const EquityMethodTransition = lazy(
  () => import("../equity-method-transition/EquityMethodTransition.tsx"),
);
export const ConsolidationElimination = lazy(
  () => import("../consolidation/ConsolidationElimination.tsx"),
);
export const LeaseLiability = lazy(() => import("../lease/LeaseLiability.tsx"));
export const SaleLeaseback = lazy(() => import("../sale-leaseback/SaleLeaseback.tsx"));
export const DebtInvestment = lazy(() => import("../financial-instruments/DebtInvestment.tsx"));
export const FvociDebt = lazy(() => import("../financial-instruments/FvociDebt.tsx"));
export const FairValueInvestment = lazy(
  () => import("../financial-instruments/FairValueInvestment.tsx"),
);
export const ExpectedCreditLoss = lazy(
  () => import("../financial-instruments/ExpectedCreditLoss.tsx"),
);
export const BondPayable = lazy(() => import("../financial-instruments/BondPayable.tsx"));
export const FixedAssetDepreciation = lazy(
  () => import("../fixed-assets/FixedAssetDepreciation.tsx"),
);
export const RevenueRecognition = lazy(() => import("../revenue/RevenueRecognition.tsx"));
export const JobCosting = lazy(() => import("../management/JobCosting.tsx"));
export const InvestmentCenter = lazy(() => import("../management/InvestmentCenter.tsx"));
export const TransferPricing = lazy(() => import("../management/TransferPricing.tsx"));
export const VariableCosting = lazy(() => import("../management/VariableCosting.tsx"));
export const SupportAllocation = lazy(() => import("../management/SupportAllocation.tsx"));
export const IntangibleAssets = lazy(() => import("../intangible/IntangibleAssets.tsx"));
export const EarningsPerShare = lazy(() => import("../earnings/EarningsPerShare.tsx"));
export const JointProducts = lazy(() => import("../management/JointProducts.tsx"));
export const CashBudget = lazy(() => import("../management/CashBudget.tsx"));
export const Provisions = lazy(() => import("../provisions/Provisions.tsx"));
export const BorrowingCosts = lazy(() => import("../borrowing-costs/BorrowingCosts.tsx"));
export const HighLow = lazy(() => import("../high-low/HighLow.tsx"));
export const SalesMix = lazy(() => import("../sales-mix/SalesMix.tsx"));
export const GovernmentGrant = lazy(() => import("../government-grant/GovernmentGrant.tsx"));
export const InvestmentProperty = lazy(
  () => import("../investment-property/InvestmentProperty.tsx"),
);
export const AssetGroupImpairment = lazy(
  () => import("../asset-group-impairment/AssetGroupImpairment.tsx"),
);
export const CostOfCapital = lazy(() => import("../cost-of-capital/CostOfCapital.tsx"));
export const EconomicValueAdded = lazy(
  () => import("../economic-value-added/EconomicValueAdded.tsx"),
);
export const ShareBasedPayment = lazy(() => import("../share-based-payment/ShareBasedPayment.tsx"));
export const DebtRestructuring = lazy(() => import("../debt-restructuring/DebtRestructuring.tsx"));
export const CreditPolicy = lazy(() => import("../credit-policy/CreditPolicy.tsx"));
export const OptimalCashBalance = lazy(
  () => import("../optimal-cash-balance/OptimalCashBalance.tsx"),
);
export const FinancialLeverage = lazy(() => import("../financial-leverage/FinancialLeverage.tsx"));
export const CapitalStructure = lazy(() => import("../capital-structure/CapitalStructure.tsx"));
export const DividendPolicy = lazy(() => import("../dividend-policy/DividendPolicy.tsx"));
export const FundingNeedForecast = lazy(
  () => import("../funding-need-forecast/FundingNeedForecast.tsx"),
);
export const BondValuation = lazy(() => import("../bond-valuation/BondValuation.tsx"));
export const StockValuation = lazy(() => import("../stock-valuation/StockValuation.tsx"));
export const EnterpriseValuation = lazy(
  () => import("../enterprise-valuation/EnterpriseValuation.tsx"),
);
export const ProductPricing = lazy(() => import("../product-pricing/ProductPricing.tsx"));
export const NonmonetaryExchange = lazy(
  () => import("../nonmonetary-exchange/NonmonetaryExchange.tsx"),
);
export const FxStatementTranslation = lazy(
  () => import("../fx-statement-translation/FxStatementTranslation.tsx"),
);
export const HeldForSale = lazy(() => import("../held-for-sale/HeldForSale.tsx"));
export const LessorLease = lazy(() => import("../lessor-lease/LessorLease.tsx"));
export const LeaseOrBuy = lazy(() => import("../lease-or-buy/LeaseOrBuy.tsx"));
export const OptionValuation = lazy(() => import("../option-valuation/OptionValuation.tsx"));
export const BusinessCombination = lazy(
  () => import("../business-combination/BusinessCombination.tsx"),
);
export const SustainableGrowth = lazy(() => import("../sustainable-growth/SustainableGrowth.tsx"));
export const PortfolioRisk = lazy(() => import("../portfolio-risk/PortfolioRisk.tsx"));
export const ShortTermFinancing = lazy(
  () => import("../short-term-financing/ShortTermFinancing.tsx"),
);
export const ConvertibleBond = lazy(() => import("../convertible-bond/ConvertibleBond.tsx"));
export const ProjectSensitivity = lazy(
  () => import("../project-sensitivity/ProjectSensitivity.tsx"),
);
export const UnequalLifeProjects = lazy(
  () => import("../unequal-life-projects/UnequalLifeProjects.tsx"),
);
export const ManagerialStatementAnalysis = lazy(
  () => import("../managerial-statement-analysis/ManagerialStatementAnalysis.tsx"),
);
export const VariableConsideration = lazy(
  () => import("../variable-consideration/VariableConsideration.tsx"),
);
export const CustomerLoyaltyPoints = lazy(
  () => import("../customer-loyalty-points/CustomerLoyaltyPoints.tsx"),
);
export const SalesWithRightOfReturn = lazy(
  () => import("../sales-with-right-of-return/SalesWithRightOfReturn.tsx"),
);
export const ContractCosts = lazy(() => import("../contract-costs/ContractCosts.tsx"));
export const SignificantFinancing = lazy(
  () => import("../significant-financing/SignificantFinancing.tsx"),
);
export const WorkingCapitalFinancing = lazy(
  () => import("../working-capital-financing/WorkingCapitalFinancing.tsx"),
);
export const SafetyStock = lazy(() => import("../safety-stock/SafetyStock.tsx"));
export const GradualSupply = lazy(() => import("../gradual-supply/GradualSupply.tsx"));
export const FairValueMeasurement = lazy(
  () => import("../fair-value-measurement/FairValueMeasurement.tsx"),
);
export const DefinedBenefitPlan = lazy(
  () => import("../defined-benefit-plan/DefinedBenefitPlan.tsx"),
);
export const SubsequentEvents = lazy(() => import("../subsequent-events/SubsequentEvents.tsx"));
export const ErrorCorrection = lazy(() => import("../error-correction/ErrorCorrection.tsx"));
export const AccountingPolicyChange = lazy(
  () => import("../accounting-policy-change/AccountingPolicyChange.tsx"),
);
export const EconomicOrderQuantity = lazy(() => import("../management/EconomicOrderQuantity.tsx"));
export const CostingPostings = lazy(() => import("../CostingPostings.tsx"));
export const BankStatements = lazy(() => import("../BankStatements.tsx"));
export const CashForecast = lazy(() => import("../cash-forecast/CashForecast.tsx"));
export const DeferralSchedules = lazy(() => import("../DeferralSchedules.tsx"));

// The sandbox banner and the app-bar company switch share one chunk and one preload entry.
const appBar = () => import("../companies/sandbox-banner.tsx");
export const SandboxBanner = lazy(() => appBar().then((bar) => ({ default: bar.SandboxBanner })));
export const CompanySwitch = lazy(() =>
  appBar().then((bar) => ({ default: bar.AppCompanySwitch })),
);
