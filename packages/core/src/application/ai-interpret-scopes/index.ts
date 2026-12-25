import { DomainError, checkedCode, checkedTeachingMonth } from "@erp/core/domain";
import type { CostingPostingScope } from "../costing-posting-repository.ts";
import { interpretScopes, type ScopeEntry } from "./registry.ts";
import type { AiInterpretScope } from "./request-scope.ts";
import type { SettlementPreviewReader } from "./trade-settlement.ts";
import type { ActionPreviewReader } from "./trade-action.ts";
import type { CashForecastReader } from "./cash-forecast.ts";
import type { BankStatementReader } from "./bank-statement.ts";
import type { DeferralScheduleReader } from "./deferral-schedule.ts";
import type {
  CvpContext,
  InsightContext,
  BudgetContext,
  ScenarioContext,
  SegmentContext,
  StatementsContext,
  VarianceContext,
  AgeingContext,
  ReconciliationContext,
  TradeItemContext,
  CloseContext,
  TaxStatementContext,
  FxRevaluationContext,
  FlexibleBudgetContext,
  CapitalBudgetContext,
  ActivityCostingContext,
  BankReconciliationContext,
  ProcessCostingContext,
  BadDebtAllowanceContext,
  SpecialOrderContext,
  InventoryCostingContext,
  MakeOrBuyContext,
  InventoryWriteDownContext,
  JournalEntryContext,
  KeepOrDropContext,
  ProductMixContext,
  InventoryItemContext,
  ProfitAppropriationContext,
  InvestmentCenterContext,
  TradeOrderContext,
  TradeQuoteContext,
  TransferPricingContext,
  TradeInvoiceListContext,
  TradeOrderListContext,
  TradeQuoteListContext,
  DeferredTaxContext,
  TradeInvoiceContext,
  JobCostingContext,
  EquityMethodContext,
  ConsolidationEliminationContext,
  LeaseLiabilityContext,
  CostingPostingContext,
  CostingPostingRefusedContext,
  DebtInvestmentContext,
  FvociDebtContext,
  FairValueInvestmentContext,
  CostingRunContext,
  TradeSettlementContext,
  ExpectedCreditLossContext,
  BondPayableContext,
  TradeActionContext,
  FixedAssetDepreciationContext,
  VariableCostingContext,
  RevenueRecognitionContext,
  SupportAllocationContext,
  IntangibleAssetContext,
  JointProductsContext,
  EarningsPerShareContext,
  CashBudgetContext,
  ProvisionsContext,
  EconomicOrderQuantityContext,
  BorrowingCostsContext,
  HighLowContext,
  SalesMixContext,
  GovernmentGrantContext,
  InvestmentPropertyContext,
  LedgerAccountContext,
  BusinessEventContext,
  FxRateContext,
  ChartAccountContext,
  DimensionConfigContext,
  TradeConfigContext,
  CashForecastContext,
  AssetGroupImpairmentContext,
  BankStatementInterpretContext,
  CostOfCapitalContext,
  DeferralScheduleInterpretContext,
  EconomicValueAddedContext,
  ShareBasedPaymentContext,
  DebtRestructuringContext,
  CreditPolicyContext,
  OptimalCashBalanceContext,
  NonmonetaryExchangeContext,
  FxStatementTranslationContext,
  HeldForSaleContext,
  FinancialLeverageContext,
  SubsequentEventsContext,
  ErrorCorrectionContext,
  DividendPolicyContext,
  AccountingPolicyChangeContext,
  FundingNeedForecastContext,
  BondValuationContext,
  StockValuationContext,
  EnterpriseValuationContext,
  ProductPricingContext,
  LessorLeaseContext,
  LeaseOrBuyContext,
  OptionValuationContext,
  BusinessCombinationContext,
  SustainableGrowthContext,
  ShortTermFinancingContext,
  FairValueMeasurementContext,
  PortfolioRiskContext,
  DefinedBenefitPlanContext,
  ConvertibleBondContext,
  EquityMethodTransitionContext,
  ProjectSensitivityContext,
  SaleLeasebackContext,
  ManagerialStatementAnalysisContext,
  VariableConsiderationContext,
  WorkingCapitalFinancingContext,
  CustomerLoyaltyPointsContext,
  SafetyStockContext,
  SalesWithRightOfReturnContext,
  GradualSupplyContext,
  ContractCostsContext,
  UnequalLifeProjectsContext,
  SignificantFinancingContext,
  CapitalStructureContext,
} from "./contexts.ts";

export type * from "./contexts.ts";
export type { AiInterpretScope } from "./request-scope.ts";
/** AI-31 (D1167 ②): the demo adapter states the same claims the Copilot instruction carries. */
export { type TradeConfigClaims, tradeConfigClaims } from "./trade-config-claims.ts";
export { cashForecastContextOf } from "./cash-forecast.ts";
export { bankStatementContextOf } from "./bank-statement.ts";
export { type BankStatementState, bankStatementState } from "./bank-statement-instructions.ts";
export { deferralScheduleContextOf } from "./deferral-schedule.ts";
export {
  type DeferralScheduleState,
  deferralScheduleState,
} from "./deferral-schedule-instructions.ts";
/** AI-17 (D1012): the interpretation's clock; a scope that needs the business day reads it once. */
export interface InterpretClock {
  now(): string;
}
/** AI-23 (D1072): the application reads a scope runs besides the repository; each one optional. */
export interface InterpretReaders {
  readonly settlement?: SettlementPreviewReader;
  readonly action?: ActionPreviewReader;
  /** FG27-A (D1185 ②). */
  readonly cashForecast?: CashForecastReader;
  /** FG26-C (§10). */
  readonly bankStatement?: BankStatementReader;
  /** FG32-A (§10). */
  readonly deferralSchedule?: DeferralScheduleReader;
}
export interface AiInterpretRequest {
  readonly company: string;
  readonly month: string;
  readonly scope: AiInterpretScope;
  readonly question?: string | undefined;
  readonly teaching: boolean;
  readonly language: "zh" | "en";
}
export type AiInterpretContext =
  | StatementsContext
  | ScenarioContext
  | CvpContext
  | InsightContext
  | BudgetContext
  | SegmentContext
  | VarianceContext
  | AgeingContext
  | ReconciliationContext
  | TradeItemContext
  | CloseContext
  | TaxStatementContext
  | FxRevaluationContext
  | FlexibleBudgetContext
  | CapitalBudgetContext
  | ActivityCostingContext
  | BankReconciliationContext
  | ProcessCostingContext
  | BadDebtAllowanceContext
  | SpecialOrderContext
  | InventoryCostingContext
  | MakeOrBuyContext
  | InventoryWriteDownContext
  | JournalEntryContext
  | KeepOrDropContext
  | ProductMixContext
  | ProfitAppropriationContext
  | InvestmentCenterContext
  | InventoryItemContext
  | TradeOrderContext
  | TradeQuoteContext
  | TransferPricingContext
  | TradeInvoiceListContext
  | TradeOrderListContext
  | TradeQuoteListContext
  | DeferredTaxContext
  | TradeInvoiceContext
  | JobCostingContext
  | EquityMethodContext
  | ConsolidationEliminationContext
  | LeaseLiabilityContext
  | CostingPostingContext
  | CostingPostingRefusedContext
  | DebtInvestmentContext
  | FvociDebtContext
  | FairValueInvestmentContext
  | CostingRunContext
  | TradeSettlementContext
  | ExpectedCreditLossContext
  | BondPayableContext
  | TradeActionContext
  | FixedAssetDepreciationContext
  | VariableCostingContext
  | RevenueRecognitionContext
  | SupportAllocationContext
  | IntangibleAssetContext
  | JointProductsContext
  | EarningsPerShareContext
  | CashBudgetContext
  | ProvisionsContext
  | EconomicOrderQuantityContext
  | BorrowingCostsContext
  | HighLowContext
  | SalesMixContext
  | GovernmentGrantContext
  | InvestmentPropertyContext
  | LedgerAccountContext
  | BusinessEventContext
  | FxRateContext
  | ChartAccountContext
  | DimensionConfigContext
  | TradeConfigContext
  | CashForecastContext
  | AssetGroupImpairmentContext
  | BankStatementInterpretContext
  | CostOfCapitalContext
  | DeferralScheduleInterpretContext
  | EconomicValueAddedContext
  | ShareBasedPaymentContext
  | DebtRestructuringContext
  | CreditPolicyContext
  | OptimalCashBalanceContext
  | NonmonetaryExchangeContext
  | FxStatementTranslationContext
  | HeldForSaleContext
  | FinancialLeverageContext
  | SubsequentEventsContext
  | ErrorCorrectionContext
  | DividendPolicyContext
  | AccountingPolicyChangeContext
  | FundingNeedForecastContext
  | BondValuationContext
  | StockValuationContext
  | EnterpriseValuationContext
  | ProductPricingContext
  | LessorLeaseContext
  | LeaseOrBuyContext
  | OptionValuationContext
  | BusinessCombinationContext
  | SustainableGrowthContext
  | ShortTermFinancingContext
  | FairValueMeasurementContext
  | PortfolioRiskContext
  | DefinedBenefitPlanContext
  | ConvertibleBondContext
  | EquityMethodTransitionContext
  | ProjectSensitivityContext
  | SaleLeasebackContext
  | ManagerialStatementAnalysisContext
  | VariableConsiderationContext
  | WorkingCapitalFinancingContext
  | CustomerLoyaltyPointsContext
  | SafetyStockContext
  | SalesWithRightOfReturnContext
  | GradualSupplyContext
  | ContractCostsContext
  | UnequalLifeProjectsContext
  | SignificantFinancingContext
  | CapitalStructureContext;

export function checkedInterpretRequest(input: AiInterpretRequest): ScopeEntry {
  checkedCode(input.company);
  checkedTeachingMonth(input.month);
  const scope = Object.hasOwn(interpretScopes, input.scope?.kind)
    ? interpretScopes[input.scope.kind]
    : undefined;
  if (
    !scope?.accepts(input) ||
    typeof input.teaching !== "boolean" ||
    !["zh", "en"].includes(input.language) ||
    (input.question !== undefined &&
      (typeof input.question !== "string" || input.question.length > 500))
  )
    throw new DomainError("INVALID_INPUT");
  return scope;
}

export function readInterpretContext(
  repo: CostingPostingScope,
  input: AiInterpretRequest,
  clock?: InterpretClock,
  readers?: InterpretReaders,
) {
  return checkedInterpretRequest(input).read(repo, input, clock, readers);
}
