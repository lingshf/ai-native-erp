import type { MasterDataService } from "./master-data.ts";
import type { DimensionService } from "./dimensions.ts";
import type { JournalService } from "./journals.ts";
import type { BusinessEventService } from "./business-events.ts";
import type { ReportService } from "./reports.ts";
import type { ManagementAccountingService } from "./management-accounting/actuals.ts";
import type { SegmentsService } from "./management-accounting/allocation.ts";
import type { InsightsService } from "./insights.ts";
import type { BudgetService } from "./management-accounting/budgets.ts";
import type { VarianceService } from "./management-accounting/variance.ts";
import type { PeriodCloseService } from "./period-close.ts";
import type { AiContextService } from "./ai-assistant.ts";
import type { TextbookGeneratorService } from "./textbook-generator.ts";
import type { TradeMasterService } from "./trade-master.ts";
import type { TradeDocumentService } from "./trade-documents.ts";
import type { CashForecastService } from "./cash-forecast.ts";
import type { TradeQuoteService } from "./trade-quotes.ts";
import type { InventoryService } from "./inventory.ts";
import type { InventoryCountService } from "./inventory-counts.ts";
import type { FxService } from "./fx-rates.ts";
import { taxSettlementLanes, type TaxSettlementApi } from "./tax-settlement.ts";
import { fxRevaluationLanes, type FxRevaluationApi } from "./fx-revaluation.ts";
import { costingPostingLanes, type CostingPostingApi } from "./costing-posting.ts";
import { bankStatementLanes, type BankStatementApi } from "./bank-statements.ts";
import { deferralScheduleLanes, type DeferralScheduleApi } from "./deferral-schedules.ts";
import { accrualLanes, type AccrualApi } from "./accruals.ts";

export type ExecutionLane = "write" | "heavy" | "light";
export interface ApplicationServices {
  trade: Pick<TradeMasterService, "list" | "get" | "save">;
  tradeDocs: Pick<
    TradeDocumentService,
    | "createOrder"
    | "order"
    | "orderInvoicing"
    | "listOrders"
    | "previewOrder"
    | "preview"
    | "confirm"
    | "list"
    | "detail"
    | "openItems"
    | "previewSettlement"
    | "confirmSettlement"
    | "previewAction"
    | "confirmAction"
    | "actions"
    | "report"
    | "reconciliation"
    | "itemDetail"
  >;
  tradeQuotes: Pick<
    TradeQuoteService,
    "createQuote" | "quote" | "listQuotes" | "previewQuote" | "convertQuote" | "currentBusinessDay"
  >;
  inventory: Pick<InventoryService, "balances" | "balance" | "movements" | "layers">;
  inventoryCounts: Pick<
    InventoryCountService,
    | "submit"
    | "previewApprove"
    | "approve"
    | "reject"
    | "previewCancel"
    | "cancel"
    | "list"
    | "detail"
    | "lines"
    | "previewDraft"
  >;
  fx: Pick<
    FxService,
    | "currencies"
    | "currency"
    | "registerCurrency"
    | "deactivateCurrency"
    | "rates"
    | "addRate"
    | "effectiveRate"
    | "registerAccountCurrency"
    | "accountCurrencies"
    | "settings"
    | "effectiveSettings"
    | "saveSettings"
  >;
  tax: TaxSettlementApi;
  fxRevaluation: FxRevaluationApi;
  costingPosting: CostingPostingApi;
  bankStatement: BankStatementApi;
  deferralSchedule: DeferralScheduleApi;
  accrual: AccrualApi;
  masterData: Pick<
    MasterDataService,
    | "initialize"
    | "createCompany"
    | "companies"
    | "accounts"
    | "account"
    | "saveAccount"
    | "periods"
    | "setPeriod"
  >;
  dimensions: Pick<DimensionService, "list" | "catalog" | "save">;
  journals: Pick<
    JournalService,
    "list" | "draft" | "entry" | "save" | "saveDraft" | "remove" | "preview" | "confirm"
  >;
  events: Pick<
    BusinessEventService,
    | "masters"
    | "saveMaster"
    | "rules"
    | "saveRule"
    | "preview"
    | "detail"
    | "list"
    | "confirm"
    | "enqueue"
    | "queue"
    | "transferPreview"
    | "transfer"
    | "withdraw"
    | "openItems"
  >;
  reports: Pick<ReportService, "report" | "reconciliation" | "ledger">;
  managementAccounting: Pick<ManagementAccountingService, "actuals">;
  segments: Pick<SegmentsService, "read" | "allocate">;
  insights: Pick<InsightsService, "read">;
  budgets: Pick<BudgetService, "budget" | "saveBudget" | "budgetActual">;
  variance: Pick<VarianceService, "calculate">;
  closing: Pick<PeriodCloseService, "preview" | "confirm" | "openNext" | "checklist">;
  aiContext: Pick<
    AiContextService,
    | "draft"
    | "explain"
    | "intent"
    | "interpret"
    | "budgetDraft"
    | "settlementMatch"
    | "intentTaxCodes"
  >;
  textbook: Pick<TextbookGeneratorService, "catalogue" | "create" | "postSamples">;
  cashForecast: Pick<CashForecastService, "cashForecast">;
}

export const applicationLanes = {
  trade: { list: "light", get: "light", save: "write" },
  tradeDocs: {
    report: "heavy",
    reconciliation: "heavy",
    itemDetail: "light",
    previewAction: "heavy",
    confirmAction: "write",
    actions: "light",
    previewSettlement: "heavy",
    confirmSettlement: "write",
    createOrder: "write",
    order: "light",
    orderInvoicing: "light",
    listOrders: "light",
    previewOrder: "light",
    preview: "heavy",
    confirm: "write",
    list: "light",
    detail: "light",
    openItems: "light",
  },
  tradeQuotes: {
    createQuote: "write",
    quote: "light",
    listQuotes: "light",
    previewQuote: "light",
    convertQuote: "write",
    currentBusinessDay: "light",
  },
  inventory: { balances: "light", balance: "light", movements: "light", layers: "light" },
  inventoryCounts: {
    submit: "write",
    previewApprove: "heavy",
    approve: "write",
    reject: "write",
    previewCancel: "heavy",
    cancel: "write",
    list: "light",
    detail: "light",
    lines: "light",
    previewDraft: "light",
  },
  fx: {
    currencies: "light",
    currency: "light",
    registerCurrency: "write",
    deactivateCurrency: "write",
    rates: "light",
    addRate: "write",
    effectiveRate: "light",
    registerAccountCurrency: "write",
    accountCurrencies: "light",
    settings: "light",
    effectiveSettings: "light",
    saveSettings: "write",
  },
  tax: taxSettlementLanes,
  fxRevaluation: fxRevaluationLanes,
  costingPosting: costingPostingLanes,
  bankStatement: bankStatementLanes,
  deferralSchedule: deferralScheduleLanes,
  accrual: accrualLanes,
  masterData: {
    initialize: "write",
    createCompany: "write",
    companies: "light",
    accounts: "light",
    account: "light",
    saveAccount: "write",
    periods: "light",
    setPeriod: "write",
  },
  dimensions: { list: "light", catalog: "light", save: "write" },
  journals: {
    list: "light",
    draft: "light",
    entry: "light",
    save: "write",
    saveDraft: "write",
    remove: "write",
    preview: "heavy",
    confirm: "write",
  },
  events: {
    masters: "light",
    saveMaster: "write",
    rules: "light",
    saveRule: "write",
    preview: "heavy",
    detail: "light",
    list: "light",
    confirm: "write",
    enqueue: "write",
    queue: "light",
    transferPreview: "heavy",
    transfer: "write",
    withdraw: "write",
    openItems: "heavy",
  },
  reports: { report: "heavy", reconciliation: "heavy", ledger: "heavy" },
  managementAccounting: { actuals: "heavy" },
  segments: { read: "heavy", allocate: "heavy" },
  insights: { read: "heavy" },
  budgets: { budget: "light", saveBudget: "write", budgetActual: "heavy" },
  variance: { calculate: "heavy" },
  closing: { preview: "heavy", confirm: "write", openNext: "write", checklist: "light" },
  aiContext: {
    draft: "light",
    explain: "heavy",
    intent: "heavy",
    interpret: "heavy",
    budgetDraft: "heavy",
    settlementMatch: "heavy",
    intentTaxCodes: "light",
  },
  textbook: { catalogue: "light", create: "write", postSamples: "write" },
  cashForecast: { cashForecast: "heavy" },
} as const satisfies {
  [S in keyof ApplicationServices]: { [M in keyof ApplicationServices[S]]: ExecutionLane };
};

export type ServiceName = keyof ApplicationServices;
export type MethodName<S extends ServiceName> = keyof ApplicationServices[S] & string;
export type ServiceMethod<
  S extends ServiceName,
  M extends MethodName<S>,
> = ApplicationServices[S][M] extends (...args: infer A) => infer R
  ? { args: A; result: Awaited<R> }
  : never;
export interface ApplicationExecutor {
  execute<S extends ServiceName, M extends MethodName<S>>(
    service: S,
    method: M,
    args: ServiceMethod<S, M>["args"],
  ): Promise<ServiceMethod<S, M>["result"]>;
}
