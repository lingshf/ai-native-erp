import type { Account } from "@erp/core/domain";

export type PostingAdapterRegistry = Readonly<
  Record<string, readonly NonNullable<Account["controlModule"]>[]>
>;

// Register production adapters here when their module is implemented, never from request data.
export const postingAdapters: PostingAdapterRegistry = Object.freeze({
  TRADE: Object.freeze(["AP", "AR", "TAX", "INVENTORY"] as const),
  LEGACY: Object.freeze(["AP", "AR", "INVENTORY", "ASSET", "BANK", "TAX", "LEASE", "IC"] as const),
  TAX: Object.freeze(["TAX"] as const),
  FX: Object.freeze(["AP", "AR"] as const),
  // GL-COST-01 §4: cost postings touch no subledger, so no control account may appear.
  JOBCOST: Object.freeze([] as const),
  PROCCOST: Object.freeze([] as const),
  ABCCOST: Object.freeze([] as const),
  // FG26-C §6: bank adjustments and 1-cent corrections touch no subledger either.
  BANK: Object.freeze([] as const),
  // FG32-A §6: deferral schedules move prepaid and deferred balances to P&L, no subledger.
  DEFER: Object.freeze([] as const),
  // FG32-B §4: accruals post A and reverse it through the correction chain, no subledger.
  ACCRUE: Object.freeze([] as const),
});
