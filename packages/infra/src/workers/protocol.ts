import {
  BankAmountRangeError,
  CashForecastError,
  DomainError,
  FxError,
  StorageError,
  TaxSettlementError,
  TradeInventoryError,
} from "@erp/core/application";
import type {
  CashForecastReason,
  ExecutionLane,
  FxReason,
  ServiceName,
  TaxSettlementReason,
  TradeInventoryReason,
} from "@erp/core/application";

/** The only inventory rejection values that cross the worker boundary (INV-03, INV-11, INV-17). */
const INVENTORY_ERROR_PARAMS = [
  "earliestDate",
  "laterDocuments",
  "laterCredits",
  "laterCounts",
  "product",
  "productState",
  "products",
  "total",
  "account",
  "state",
  "action",
  "lines",
  "limit",
  "availableQuantity",
  "requiredQuantity",
  "available",
  "required",
] as const;
type InventoryErrorParam = (typeof INVENTORY_ERROR_PARAMS)[number];
/** The only FX rejection values that cross the worker boundary (FX-02, FX-04, FX-07). */
const FX_ERROR_PARAMS = [
  "currency",
  "date",
  "account",
  "itemIds",
  "count",
  "revaluationDate",
  "runId",
  "objects",
] as const;
type FxErrorParam = (typeof FX_ERROR_PARAMS)[number];
/** The only tax settlement rejection values that cross the worker boundary (TAX-03). */
const TAX_ERROR_PARAMS = ["earliestDate", "lineCount", "payableMinor", "latestEventId"] as const;
type TaxErrorParam = (typeof TAX_ERROR_PARAMS)[number];

export interface WorkerConfiguration {
  readonly filename: string;
  readonly writer: boolean;
  readonly testGate?: SharedArrayBuffer;
}
export interface WorkRequest {
  readonly type: "execute";
  readonly id: number;
  readonly service: ServiceName;
  readonly method: string;
  readonly args: readonly unknown[];
}
export type SafeWorkerError =
  | {
      readonly kind: "domain";
      readonly code: DomainError["code"];
      readonly issue: DomainError["issue"];
    }
  | {
      readonly kind: "inventory";
      readonly reason: TradeInventoryReason;
      readonly path: string;
      readonly params: Partial<Record<InventoryErrorParam, string>>;
    }
  | {
      readonly kind: "fx";
      readonly reason: FxReason;
      readonly params: Partial<Record<FxErrorParam, string>>;
    }
  | {
      readonly kind: "tax";
      readonly reason: TaxSettlementReason;
      readonly path: string;
      readonly params: Partial<Record<TaxErrorParam, string>>;
    }
  | {
      readonly kind: "cashForecast";
      readonly reason: CashForecastReason;
      readonly params: Partial<Record<"field" | "rule", string>>;
    }
  | { readonly kind: "bankAmountRange" }
  | { readonly kind: "storage"; readonly code: StorageError["code"] };
export type WorkerReply =
  | { readonly type: "ready" }
  | { readonly type: "closed" }
  | { readonly type: "startup-error" }
  | { readonly type: "result"; readonly id: number; readonly value: unknown }
  | { readonly type: "error"; readonly id: number; readonly error: SafeWorkerError };
export interface SchedulerEvent {
  readonly event: "start" | "finish" | "queued" | "ready";
  readonly id: number;
  readonly lane: ExecutionLane;
  readonly workerId: number;
  readonly readers: number;
  readonly runningHeavy: number;
  readonly queuedHeavy: number;
}
function pickParams<K extends string>(
  source: Readonly<Record<string, unknown>>,
  keys: readonly K[],
): Partial<Record<K, string>> {
  const params: Partial<Record<K, string>> = {};
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string") params[key] = value;
  }
  return params;
}
function inventoryWorkerError(error: TradeInventoryError): SafeWorkerError {
  const params = pickParams(error.params, INVENTORY_ERROR_PARAMS);
  return { kind: "inventory", reason: error.reason, path: error.issue?.path ?? "", params };
}
function taxWorkerError(error: TaxSettlementError): SafeWorkerError {
  const params = pickParams(error.params, TAX_ERROR_PARAMS);
  return { kind: "tax", reason: error.reason, path: error.issue?.path ?? "", params };
}
export function safeWorkerError(error: unknown): SafeWorkerError {
  if (error instanceof TradeInventoryError) return inventoryWorkerError(error);
  if (error instanceof FxError)
    return { kind: "fx", reason: error.reason, params: pickParams(error.params, FX_ERROR_PARAMS) };
  if (error instanceof TaxSettlementError) return taxWorkerError(error);
  if (error instanceof CashForecastError) {
    const params = pickParams(error.params, ["field", "rule"] as const);
    return { kind: "cashForecast", reason: error.reason, params };
  }
  if (error instanceof BankAmountRangeError) return { kind: "bankAmountRange" };
  if (error instanceof DomainError) return { kind: "domain", code: error.code, issue: error.issue };
  return { kind: "storage", code: error instanceof StorageError ? error.code : "STORAGE_FAILURE" };
}
export function restoreWorkerError(error: SafeWorkerError): Error {
  if (error.kind === "inventory")
    return new TradeInventoryError(error.reason, error.path, error.params);
  if (error.kind === "fx") return new FxError(error.reason, error.params);
  if (error.kind === "tax") return new TaxSettlementError(error.reason, error.params, error.path);
  if (error.kind === "cashForecast") return new CashForecastError(error.reason, error.params);
  if (error.kind === "bankAmountRange") return new BankAmountRangeError();
  return error.kind === "domain"
    ? new DomainError(error.code, error.issue)
    : new StorageError(error.code);
}
