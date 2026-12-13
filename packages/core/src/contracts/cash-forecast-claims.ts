// FG27-A (D1185 ④, S60 rules 19, 23, 27 and 31): the one place the cash forecast's claims are
// decided. cashForecast() calls it once and puts the answer in `claims`; the page, the demo answer
// and the Copilot instruction only read that field.

/** A week's closing balance, in cents. */
interface WeekBalance {
  readonly week: number;
  readonly balance: number;
}
interface Flows {
  readonly inflow: number;
  readonly outflow: number;
}
export interface CashForecastOutsideRows {
  readonly unscheduled: Flows;
  readonly excluded: Flows;
  readonly beyond: Flows;
}

export interface CashForecastClaims {
  /** `some` when any week closes below zero: the first such week, its balance and the count. */
  readonly gap:
    | { readonly kind: "none" }
    | {
        readonly kind: "some";
        readonly firstWeek: number;
        readonly balance: number;
        readonly weeks: number;
      };
  /** The lowest week-end balance; ties go to the earliest week. A fact, never a branch. */
  readonly lowest: WeekBalance;
  /** `some` when any excluded, beyond-range or unscheduled amount is non-zero. */
  readonly omitted: "none" | "some";
}

/** Decides the claims; `weeks` is never empty (1–13 weeks). */
export function cashForecastClaims(
  weeks: readonly WeekBalance[],
  rows: CashForecastOutsideRows,
): CashForecastClaims {
  const lowest = weeks.reduce((low, week) => (week.balance < low.balance ? week : low));
  const below = weeks.filter((week) => week.balance < 0);
  const first = below[0];
  const outside = [rows.unscheduled, rows.excluded, rows.beyond];
  return {
    gap: first
      ? { kind: "some", firstWeek: first.week, balance: first.balance, weeks: below.length }
      : { kind: "none" },
    lowest: { week: lowest.week, balance: lowest.balance },
    omitted: outside.some((flows) => flows.inflow !== 0 || flows.outflow !== 0) ? "some" : "none",
  };
}
