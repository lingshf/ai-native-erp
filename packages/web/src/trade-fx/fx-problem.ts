import { MasterDataFailure } from "../master-data-client.ts";
import type { Language } from "../ui/index.ts";
import { detailLabel } from "../ui/trade-invoice-detail-labels.ts";
import { fxLabel, type TradeFxKey } from "../ui/trade-fx-labels.ts";

// FX-08b (D821 design decisions 5 and 6, "入口参数与异常"): the FX rejections an entry page explains
// with its own sentence and next step. Documents always use the spot rate, so the missing-rate link
// asks for a spot rate.
const reasonKeys = {
  FX_RATE_MISSING: "tfx.rateMissing",
  FX_RATE_STALE: "tfx.rateStale",
  FX_CURRENCY_UNKNOWN: "tfx.currencyUnknown",
  FX_POLICY_MISSING: "tfx.policyMissing",
  FX_CASH_CURRENCY: "tfx.cashCurrency",
  FX_AMOUNT_ZERO: "tfx.amountZero",
  FX_ITEM_SOURCE_MISSING: "tfx.itemSourceMissing",
  FX_SETTLEMENT_BEFORE_REVALUATION: "tfx.settlementBeforeRevaluation",
} as const satisfies Record<string, TradeFxKey>;
export type FxReason = keyof typeof reasonKeys;
export type FxProblem = { reason: FxReason; currency: string; date: string };

const isReason = (value: unknown): value is FxReason =>
  typeof value === "string" && value in reasonKeys;

/** The FX rejection `error` carries, or null when it is not one this page explains. */
export function fxProblem(error: unknown): FxProblem | null {
  if (!(error instanceof MasterDataFailure) || !error.detail) return null;
  const { reason, currency = "", date = "" } = error.detail.params;
  if (!isReason(reason)) return null;
  return { reason, currency: String(currency), date: String(date) };
}

/** `/fx-rates?company=&type=spot&currency=&from=` (the FX-03 address). */
export function spotRateLink(company: string, { currency, date }: FxProblem) {
  return `/fx-rates?${new URLSearchParams({ company, type: "spot", currency, from: date })}`;
}

export function fxProblemText(language: Language, problem: FxProblem): string {
  const type = detailLabel(language, "tinv.fx.spot");
  return fxLabel(language, reasonKeys[problem.reason], {
    currency: problem.currency,
    date: problem.date,
    type: language === "en" ? type.toLowerCase() : type,
  });
}
