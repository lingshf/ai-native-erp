import { type CashForecastContext, cashForecastContextOf } from "@erp/core/application";
import type { CashForecastAssumptions } from "@erp/core/contracts/cash-forecast";
import {
  CASH_FORECAST_MAX_MINOR,
  type CashForecastItem,
  type CashForecastSources,
  cashForecast,
} from "@erp/core/contracts/cash-forecast-calc";
import { seededRandom } from "./random-trade-config.ts";

// FG27-A (D1185 ④, D990): `cashForecast` demo contexts built the way the reader builds them —
// sources through the pure forecast, then the whitelist mapping — so every sample is reachable.
type Next = ReturnType<typeof seededRandom>;

const MAX = Number(CASH_FORECAST_MAX_MINOR);
const shared = { teaching: true, language: "zh" } as const;

export const baseAssumptions: CashForecastAssumptions = {
  month: "2026-03",
  weeks: 8,
  arDelay: 0,
  apDelay: 0,
  overdue: "firstWeek",
};

/** The context of `sources` under `assumptions`, or null when a slot leaves the domain (422). */
export function forecastContext(
  sources: CashForecastSources,
  assumptions: CashForecastAssumptions = baseAssumptions,
  scale = 2,
): CashForecastContext | null {
  const outcome = cashForecast(sources, assumptions);
  if (outcome.status !== "result") return null;
  return cashForecastContextOf({ assumptions, ...outcome.figures }, scale, shared);
}

const item = (
  side: CashForecastItem["side"],
  dueDate: string | null,
  amount: number,
  kind: CashForecastItem["kind"] = "invoice",
): CashForecastItem => ({ side, kind, dueDate, amount });

/**
 * The widest context the reader can build: 13 weeks, both delays at 90, overdue left out, opening
 * −MAX+1 so week 13's outflow of 1 ends at −MAX (lowest in week 13, every week below zero), and
 * MAX in each of the six rows outside the weeks, at scale 4 (16-character amounts).
 */
export function widestForecastContext(): CashForecastContext {
  const assumptions = {
    ...baseAssumptions,
    weeks: 13,
    arDelay: 90,
    apDelay: 90,
    overdue: "exclude",
  } as const;
  const sources = {
    cash: [-(MAX - 1)],
    items: [
      item("AP", "2026-03-01", 1),
      ...(["AR", "AP"] as const).flatMap((side) => [
        item(side, "2025-10-01", MAX),
        item(side, "2027-01-01", MAX),
        item(side, null, MAX, "credit"),
      ]),
    ],
  };
  // The AP item due 03-01 plus a 90-day delay lands on 05-30, day 90 from the start: week 13.
  const context = forecastContext(sources, assumptions, 4);
  if (!context) throw new Error("the widest sources must stay in range");
  return context;
}

const DAY = 86_400_000;
const dueDate = (next: Next) =>
  new Date(Date.UTC(2025, 9, 1) + next(400) * DAY).toISOString().slice(0, 10);

/** Random sources under random assumptions; amounts reach MAX so some leave the domain. */
export function randomForecast(next: Next) {
  const big = () => (next(4) ? next(1_000_000_00) : next(MAX));
  const sides = ["AR", "AP"] as const;
  const kinds = ["invoice", "invoice", "credit", "advance"] as const;
  const items = Array.from({ length: next(40) }, () => {
    const kind = kinds[next(kinds.length)]!;
    return item(sides[next(2)]!, kind === "invoice" && next(5) ? dueDate(next) : null, big(), kind);
  });
  const cash = Array.from({ length: 1 + next(5) }, () => big() * (next(2) ? 1 : -1));
  const assumptions = {
    month: `2026-0${1 + next(9)}`,
    weeks: 1 + next(13),
    arDelay: next(91),
    apDelay: next(91),
    overdue: next(2) ? "firstWeek" : "exclude",
  } as const;
  return { sources: { cash, items }, assumptions, scale: next(5) };
}

/** `count` in-range contexts from the seed, each with the sources that built it. */
export function seededForecastContexts(seed: number, count: number) {
  const next = seededRandom(seed);
  const contexts: { index: number; context: CashForecastContext }[] = [];
  for (let index = 0; contexts.length < count; index += 1) {
    const { sources, assumptions, scale } = randomForecast(next);
    const context = forecastContext(sources, assumptions, scale);
    if (context) contexts.push({ index, context });
  }
  return contexts;
}
