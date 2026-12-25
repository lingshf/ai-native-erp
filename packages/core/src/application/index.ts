export * from "./storage.ts";
export * from "./master-data.ts";
export * from "./dimensions.ts";
export * from "./journals.ts";
export * from "./ai-origins.ts";
export * from "./business-events.ts";
export type * from "./legacy-teaching.ts";
export * from "./legacy-query.ts";
export { DomainError } from "@erp/core/domain";

export interface RuntimeInfo {
  readonly service: "ai-native-erp";
  readonly profile: "local";
  readonly data: "unconfigured" | "configured";
}

export interface RuntimeInfoPort {
  getRuntimeInfo(): RuntimeInfo;
}

export class RuntimeInfoService {
  private readonly runtime: RuntimeInfoPort;
  constructor(runtime: RuntimeInfoPort) {
    this.runtime = runtime;
  }

  getRuntimeInfo(): RuntimeInfo {
    return this.runtime.getRuntimeInfo();
  }
}
export * from "./reports.ts";
export * from "./management-accounting/cvp.ts";
export * from "./management-accounting/actuals.ts";
export * from "./management-accounting/segments.ts";
export * from "./management-accounting/allocation.ts";
export * from "./insights.ts";
export * from "./management-accounting/budgets.ts";
export * from "./management-accounting/budget-actual.ts";
export * from "./management-accounting/variance.ts";
export * from "./period-close.ts";
export * from "./close-checklist.ts";
export * from "./legacy-period.ts";
export * from "./ai-assistant.ts";
export * from "./ai-intent.ts";
export * from "./ai-interpret.ts";
export * from "./ai-budget-draft.ts";
export * from "./ai-settlement-suggest.ts";
export * from "./use-cases.ts";
export * from "./textbook-generator.ts";
export { postingAdapters, type PostingAdapterRegistry } from "./posting-adapters.ts";
export * from "./trade-master.ts";
export * from "./trade-documents.ts";
export * from "./trade-quotes.ts";
export type { TradeQuoteListSummaryRow } from "./trade-quote-list-summary.ts";
export * from "./inventory.ts";
export type { InventoryCountService } from "./inventory-counts.ts";
export * from "./trade-reporting.ts";
export * from "./trade-inventory-repository.ts";
export * from "./trade-inventory-errors.ts";
export * from "./tax-settlement-repository.ts";
export type { AccountCurrency, FxCurrency, FxCurrencyRepository } from "./fx-currencies.ts";
export * from "./fx-rates.ts";
export * from "./fx-settings.ts";
export { FxError, type FxReason } from "./fx-errors.ts";
export {
  CashForecastError,
  CashForecastService,
  type CashForecastReason,
} from "./cash-forecast.ts";
export type {
  FxTradeAmountsRepository,
  FxTradeRows,
  StoredFxDocument,
} from "./trade-fx-amounts.ts";
export type * from "./trade-fx-settlement-repository.ts";
export * from "./tax-settlement-errors.ts";
export * from "./tax-settlement.ts";
export type * from "./tax-settlement-requests.ts";
export type * from "./tax-settlement-actions.ts";
export type { TaxConfirmResult } from "./tax-settlement-replay.ts";
export * from "./fx-revaluation.ts";
export type * from "./fx-revaluation-repository.ts";
export { assertNotRevalued } from "./fx-revaluation-guard.ts";
export * from "./costing-posting.ts";
export type * from "./costing-posting-repository.ts";
export { evaluateCostingPosting } from "./costing-posting-evaluate.ts";
export {
  costingCommandKey,
  costingIds,
  costingReversalKey,
  costingRunId,
} from "./costing-posting-keys.ts";
export * from "./management-accounting/flexible-budget.ts";
export * from "./management-accounting/capital-budgeting.ts";
export * from "./management-accounting/activity-costing.ts";
export * from "./bank-reconciliation.ts";
export * from "./process-costing.ts";
export * from "./bad-debt-allowance.ts";
export * from "./special-order.ts";
export * from "./inventory-costing.ts";
export * from "./make-or-buy.ts";
export * from "./inventory-write-down.ts";
export * from "./keep-or-drop.ts";
export * from "./product-mix.ts";
export * from "./profit-appropriation.ts";
export * from "./investment-center.ts";
export * from "./transfer-pricing.ts";
export * from "./deferred-tax.ts";
export * from "./deferred-tax-movements.ts";
export * from "./job-costing.ts";
export * from "./equity-method.ts";
export * from "./consolidation-elimination.ts";
export * from "./lease-liability.ts";
export * from "./debt-investment.ts";
export * from "./fvoci-debt.ts";
export * from "./fair-value-investment.ts";
export * from "./expected-credit-loss.ts";
export * from "./bond-payable.ts";
export * from "./fixed-asset-depreciation.ts";
export * from "./variable-costing.ts";
export * from "./revenue-recognition.ts";
export * from "./support-allocation.ts";
export * from "./intangible-asset.ts";
export * from "./joint-products.ts";
export * from "./earnings-per-share.ts";
export * from "./cash-budget.ts";
export * from "./provisions.ts";
export * from "./economic-order-quantity.ts";
export * from "./borrowing-costs.ts";
export * from "./high-low.ts";
export * from "./sales-mix.ts";
export * from "./government-grant.ts";
export * from "./investment-property.ts";
export * from "./asset-group-impairment.ts";
export * from "./cost-of-capital.ts";
export * from "./economic-value-added.ts";
export * from "./share-based-payment.ts";
export * from "./debt-restructuring.ts";
export * from "./credit-policy.ts";
export * from "./optimal-cash-balance.ts";
export * from "./nonmonetary-exchange.ts";
export * from "./fx-statement-translation.ts";
export * from "./held-for-sale.ts";
export * from "./financial-leverage.ts";
export * from "./subsequent-events.ts";
export * from "./error-correction.ts";
export * from "./dividend-policy.ts";
export * from "./accounting-policy-change.ts";
export * from "./funding-need-forecast.ts";
export * from "./bond-valuation.ts";
export * from "./stock-valuation.ts";
export * from "./enterprise-valuation.ts";
export * from "./product-pricing.ts";
export * from "./lessor-lease.ts";
export * from "./lease-or-buy.ts";
export * from "./option-valuation.ts";
export * from "./business-combination.ts";
export * from "./sustainable-growth.ts";
export * from "./short-term-financing.ts";
export * from "./fair-value-measurement.ts";
export * from "./portfolio-risk.ts";
export * from "./defined-benefit-plan.ts";
export * from "./convertible-bond.ts";
export * from "./equity-method-transition.ts";
export * from "./project-sensitivity.ts";
export * from "./sale-leaseback.ts";
export * from "./managerial-statement-analysis.ts";
export * from "./variable-consideration.ts";
export * from "./working-capital-financing.ts";
export * from "./customer-loyalty-points.ts";
export * from "./safety-stock.ts";
export * from "./sales-with-right-of-return.ts";
export * from "./gradual-supply.ts";
export * from "./contract-costs.ts";
export * from "./unequal-life-projects.ts";
export * from "./significant-financing.ts";
export * from "./capital-structure.ts";
export * from "./bank-statements.ts";
export type * from "./bank-statement-repository.ts";
export type * from "./bank-match-repository.ts";
export type { MatchableLine, MatchCandidate } from "./bank-matching.ts";
export type * from "./bank-adjustment-repository.ts";
export * from "./deferral-schedules.ts";
export type * from "./deferral-schedule-repository.ts";
export { scheduleStatus } from "./deferral-schedule-status.ts";
export { splitDeferral } from "./deferral-split.ts";
export * from "./accruals.ts";
export type * from "./accrual-repository.ts";
export type {
  AccrualControlRepository,
  AccrualReversalFailure,
  AccrualReversalFailureLog,
  AccrualReversalTally,
  AccrualReversalTrigger,
  OpenedPeriod,
  PendingAccrualRow,
} from "./accrual-control.ts";
