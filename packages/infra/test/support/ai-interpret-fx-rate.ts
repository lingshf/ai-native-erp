// AI-28 `fxRate` (D1105) interpretation tests: two foreign currencies of company AI (CNY, 2
// decimals) and their rate versions, written through the FX service as the rate page does.
import { FxService } from "@erp/core/application";
import type { aiHttpFixture } from "./ai-http.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
type Rate = Parameters<FxService["addRate"]>[1];

export const FX_NOTE = "Synthetic rate note";
export const FX_RECORDED_AT = "2026-03-11T08:00:00.000Z";

export const fxService = (fixture: Fixture) => new FxService(fixture.store, () => FX_RECORDED_AT);

/** Adds rate versions in order; each call on the same day is the next version. */
export async function addRates(fixture: Fixture, rates: readonly Rate[]) {
  const fx = fxService(fixture);
  for (const rate of rates) await fx.addRate("AI", { note: FX_NOTE, ...rate });
}

const jpy = (validFrom: string, rate: string) =>
  ({ type: "spot", currency: "JPY", validFrom, rate, factor: 100 }) as const;

/**
 * JPY (no decimals) spot quoted per 100: 4.90 on March 1, then March 10 at 5.00 corrected to 5.10.
 * USD (2 decimals) closing per 1: 7.10 on March 31 only.
 */
export async function seedFxRates(fixture: Fixture) {
  const fx = fxService(fixture);
  await fx.registerCurrency("AI", { code: "JPY", scale: 0 });
  await fx.registerCurrency("AI", { code: "USD", scale: 2 });
  await addRates(fixture, [
    jpy("2026-03-01", "4.90"),
    jpy("2026-03-10", "5.00"),
    jpy("2026-03-10", "5.10"),
    { type: "closing", currency: "USD", validFrom: "2026-03-31", rate: "7.1", factor: 1 },
  ]);
}

export const fxRateBody = (scope: object = {}, overrides: object = {}) => ({
  company: "AI",
  month: "2026-03",
  scope: {
    kind: "fxRate",
    type: "spot",
    currency: "JPY",
    validFrom: "2026-03-10",
    version: 1,
    correctedByShown: 2,
    ...scope,
  },
  teaching: true,
  language: "zh",
  ...overrides,
});

const jpyFacts = {
  scope: "fxRate",
  teaching: true,
  language: "zh",
  type: "spot",
  currency: "JPY",
  accountingCurrency: "CNY",
  currencyScale: 0,
  accountingScale: 2,
} as const;
const march1 = { validFrom: "2026-03-01", version: 1, rate: "4.90000000", factor: 100 };

/** The seeded contexts, key by key in the reader's order. */
export const fxRateContexts = {
  correctedSpot: {
    ...jpyFacts,
    row: { validFrom: "2026-03-10", version: 1, rate: "5.00000000", factor: 100 },
    perUnit: "0.050000000000",
    correctedBy: { version: 2, rate: "5.10000000", factor: 100 },
    previous: march1,
    trend: "up",
    example: "50.00",
  },
  currentSpot: {
    ...jpyFacts,
    row: { validFrom: "2026-03-10", version: 2, rate: "5.10000000", factor: 100 },
    perUnit: "0.051000000000",
    correctedBy: null,
    previous: march1,
    trend: "up",
    example: "51.00",
  },
  firstClosing: {
    ...jpyFacts,
    type: "closing",
    currency: "USD",
    currencyScale: 2,
    row: { validFrom: "2026-03-31", version: 1, rate: "7.10000000", factor: 1 },
    perUnit: "7.100000000000",
    correctedBy: null,
    previous: null,
    trend: null,
    example: "7100.00",
  },
} as const;
