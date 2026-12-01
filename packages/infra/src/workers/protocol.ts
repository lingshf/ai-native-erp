import { DomainError, StorageError, TradeInventoryError } from "@erp/core/application";
import type { ExecutionLane, ServiceName, TradeInventoryReason } from "@erp/core/application";

/** The only inventory rejection values that cross the worker boundary (INV-03, INV-11). */
const INVENTORY_ERROR_PARAMS = [
  "earliestDate",
  "laterDocuments",
  "laterCredits",
  "product",
  "availableQuantity",
  "requiredQuantity",
  "available",
  "required",
] as const;
type InventoryErrorParam = (typeof INVENTORY_ERROR_PARAMS)[number];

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
function inventoryWorkerError(error: TradeInventoryError): SafeWorkerError {
  const params: Partial<Record<InventoryErrorParam, string>> = {};
  for (const key of INVENTORY_ERROR_PARAMS) {
    const value = error.params[key];
    if (typeof value === "string") params[key] = value;
  }
  return { kind: "inventory", reason: error.reason, path: error.issue?.path ?? "", params };
}
export function safeWorkerError(error: unknown): SafeWorkerError {
  if (error instanceof TradeInventoryError) return inventoryWorkerError(error);
  if (error instanceof DomainError) return { kind: "domain", code: error.code, issue: error.issue };
  return { kind: "storage", code: error instanceof StorageError ? error.code : "STORAGE_FAILURE" };
}
export function restoreWorkerError(error: SafeWorkerError): Error {
  if (error.kind === "inventory")
    return new TradeInventoryError(error.reason, error.path, error.params);
  return error.kind === "domain"
    ? new DomainError(error.code, error.issue)
    : new StorageError(error.code);
}
