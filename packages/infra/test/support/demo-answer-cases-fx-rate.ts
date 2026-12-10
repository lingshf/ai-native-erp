import type { FxRateContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-28 (D1105 §4): `fxRate` demo contexts — a corrected spot row quoted per 100 with a previous
// day, a current closing row without one, a per-unit flat case and the widest context the reader
// can build (largest rate and example, both corrections and previous filled).
const spot: FxRateContext = {
  scope: "fxRate",
  teaching: true,
  language: "zh",
  type: "spot",
  currency: "JPY",
  accountingCurrency: "CNY",
  currencyScale: 0,
  accountingScale: 2,
  row: { validFrom: "2026-03-10", version: 1, rate: "5.00000000", factor: 100 },
  perUnit: "0.050000000000",
  correctedBy: { version: 2, rate: "5.10000000", factor: 100 },
  previous: { validFrom: "2026-03-01", version: 1, rate: "4.90000000", factor: 100 },
  trend: "up",
  example: "50.00",
};

const closing: FxRateContext = {
  ...spot,
  type: "closing",
  currency: "USD",
  currencyScale: 2,
  row: { validFrom: "2026-03-31", version: 3, rate: "7.10000000", factor: 1 },
  perUnit: "7.100000000000",
  correctedBy: null,
  previous: null,
  trend: null,
  example: "7100.00",
};

/** 0.05 per 1 against 5.00 per 100: the same per-unit rate. */
const flat: FxRateContext = {
  ...spot,
  row: { validFrom: "2026-03-10", version: 1, rate: "0.05000000", factor: 1 },
  correctedBy: null,
  previous: { validFrom: "2026-03-01", version: 1, rate: "5.00000000", factor: 100 },
  trend: "flat",
};

const widest: FxRateContext = {
  ...spot,
  currencyScale: 4,
  accountingScale: 4,
  row: { validFrom: "2026-12-31", version: 999_999_999, rate: "9999999.99999999", factor: 10000 },
  perUnit: "999.999999999999",
  correctedBy: { version: 999_999_999, rate: "9999999.99999999", factor: 10000 },
  previous: { validFrom: "2026-12-30", version: 999_999_999, rate: "9999999.99999999", factor: 1 },
  trend: "down",
  example: "999999999.9999",
};

export const fxRateContexts = { spot, closing, flat, widest };

export const fxRateAnswerCases: readonly AnswerCase[] = Object.entries(fxRateContexts).map(
  ([name, context]) => ({ name: `AI-28 ${name}`, context }),
);
