import { MasterDataFailure } from "../master-data-client.ts";

// FX-08b (D821 design decisions 5 and 6, "入口参数与异常"): the FX rejections an entry page explains
// with its own sentence and next step. Only the classification lives here; the copy loads with the
// FX entry chunk (fx-problem-text.tsx, D829).
const reasons = [
  "FX_RATE_MISSING",
  "FX_RATE_STALE",
  "FX_CURRENCY_UNKNOWN",
  "FX_POLICY_MISSING",
  "FX_CASH_CURRENCY",
  "FX_AMOUNT_ZERO",
  "FX_ITEM_SOURCE_MISSING",
  "FX_SETTLEMENT_BEFORE_REVALUATION",
] as const;
export type FxReason = (typeof reasons)[number];
export type FxProblem = { reason: FxReason; currency: string; date: string };

const isReason = (value: unknown): value is FxReason =>
  (reasons as readonly unknown[]).includes(value);

/** The FX rejection `error` carries, or null when it is not one this page explains. */
export function fxProblem(error: unknown): FxProblem | null {
  if (!(error instanceof MasterDataFailure) || !error.detail) return null;
  const { reason, currency = "", date = "" } = error.detail.params;
  if (!isReason(reason)) return null;
  return { reason, currency: String(currency), date: String(date) };
}
