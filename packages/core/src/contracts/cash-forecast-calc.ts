import type { CashForecastAssumptions, CashForecastResultDto } from "./cash-forecast.ts";
import { type CashForecastClaims, cashForecastClaims } from "./cash-forecast-claims.ts";

// FG27-A (D1185): the pure cash forecast, shared by the endpoint and the `cashForecast` interpret
// scope. Sums are BigInt; every rendered amount slot must stay within ±999,999,999,999.99 or the
// whole forecast is `amount_range` (no partial result). Week k is [start + 7(k−1), start + 7k − 1].

/** The largest absolute amount, in cents, any rendered slot may hold. */
export const CASH_FORECAST_MAX_MINOR = 99_999_999_999_999n;

/** One open item at the cut-off: its accounting-currency balance in cents. */
export interface CashForecastItem {
  readonly side: "AR" | "AP";
  readonly kind: "invoice" | "credit" | "advance";
  readonly dueDate: string | null;
  readonly amount: number;
}
export interface CashForecastSources {
  /** Each `cash` account's closing balance in cents (debit positive). */
  readonly cash: readonly number[];
  readonly items: readonly CashForecastItem[];
}
export type CashForecastFigures = Pick<
  CashForecastResultDto,
  "opening" | "weeks" | "unscheduled" | "excluded" | "beyond"
> & { readonly claims: CashForecastClaims };
export type CashForecastOutcome =
  | { readonly status: "result"; readonly figures: CashForecastFigures }
  | { readonly status: "amount_range" };

interface Flows {
  inflow: bigint;
  outflow: bigint;
}
const DAY = 86_400_000;
const dayOf = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;
const dateOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const noFlows = (): Flows => ({ inflow: 0n, outflow: 0n });

/** True when every amount is within the rendered-slot domain. */
export function checkCashForecastRange(amounts: Iterable<bigint | number>): boolean {
  for (const amount of amounts) {
    const value = BigInt(amount);
    if (value > CASH_FORECAST_MAX_MINOR || value < -CASH_FORECAST_MAX_MINOR) return false;
  }
  return true;
}

/** Where an item goes: a week number, or one of the three rows outside the weeks. */
function placeOf(item: CashForecastItem, assumptions: CashForecastAssumptions, start: number) {
  if (item.kind !== "invoice" || item.dueDate === null) return "unscheduled";
  const delay = item.side === "AR" ? assumptions.arDelay : assumptions.apDelay;
  const offset = dayOf(item.dueDate) + delay - start;
  if (offset < 0) return assumptions.overdue === "firstWeek" ? 1 : "excluded";
  const week = Math.floor(offset / 7) + 1;
  return week > assumptions.weeks ? "beyond" : week;
}

function addTo(flows: Flows, item: CashForecastItem) {
  if (item.side === "AR") flows.inflow += BigInt(item.amount);
  else flows.outflow += BigInt(item.amount);
}

function bucketed(sources: CashForecastSources, assumptions: CashForecastAssumptions) {
  const start = dayOf(`${assumptions.month}-01`);
  const weeks = Array.from({ length: assumptions.weeks }, noFlows);
  const rows = { unscheduled: noFlows(), excluded: noFlows(), beyond: noFlows() };
  for (const item of sources.items) {
    const place = placeOf(item, assumptions, start);
    addTo(typeof place === "number" ? weeks[place - 1]! : rows[place], item);
  }
  return { start, weeks, rows };
}

const numbers = ({ inflow, outflow }: Flows) => ({
  inflow: Number(inflow),
  outflow: Number(outflow),
});

/** The forecast, or `amount_range` when any rendered slot leaves the domain. */
export function cashForecast(
  sources: CashForecastSources,
  assumptions: CashForecastAssumptions,
): CashForecastOutcome {
  const { start, weeks, rows } = bucketed(sources, assumptions);
  const opening = sources.cash.reduce((sum, value) => sum + BigInt(value), 0n);
  let balance = opening;
  const exactWeeks = weeks.map((flows, index) => {
    const net = flows.inflow - flows.outflow;
    balance += net;
    return { ...flows, net, balance, from: start + 7 * index };
  });
  const slots = [
    opening,
    ...exactWeeks.flatMap((week) => [week.inflow, week.outflow, week.net, week.balance]),
    ...Object.values(rows).flatMap((flows) => [flows.inflow, flows.outflow]),
  ];
  if (!checkCashForecastRange(slots)) return { status: "amount_range" };
  const shownWeeks = exactWeeks.map((week, index) => ({
    week: index + 1,
    from: dateOf(week.from),
    to: dateOf(week.from + 6),
    ...numbers(week),
    net: Number(week.net),
    balance: Number(week.balance),
  }));
  const shownRows = {
    unscheduled: numbers(rows.unscheduled),
    excluded: numbers(rows.excluded),
    beyond: numbers(rows.beyond),
  };
  const claims = cashForecastClaims(shownWeeks, shownRows);
  return {
    status: "result",
    figures: { opening: Number(opening), weeks: shownWeeks, ...shownRows, claims },
  };
}
