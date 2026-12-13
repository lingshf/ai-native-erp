// FG27-A (D1185): the pure cash forecast — the task book's use cases 1–7 and 9 over its fixed
// ledger, the field rules, the claims (ties, zero is no gap) and the amount-slot boundary.
import {
  type CashForecastAssumptions,
  cashForecastAssumptions,
  cashForecastIssues,
} from "@erp/core/contracts/cash-forecast";
import {
  CASH_FORECAST_MAX_MINOR,
  type CashForecastItem,
  cashForecast,
} from "@erp/core/contracts/cash-forecast-calc";
import { describe, expect, it } from "vitest";

const K = 100_000; // 1,000.00 in cents
const due = (day: number) => new Date(Date.UTC(2026, 2, 1 + day)).toISOString().slice(0, 10);
const invoice = (side: "AR" | "AP", day: number, thousands: number): CashForecastItem => ({
  side,
  kind: "invoice",
  dueDate: due(day),
  amount: thousands * K,
});
const ledger = {
  cash: [50 * K],
  items: [
    invoice("AR", 3, 30),
    invoice("AR", 10, 20),
    invoice("AR", -5, 5),
    invoice("AP", 5, 60),
    invoice("AP", 20, 40),
    { side: "AR", kind: "credit", dueDate: due(0), amount: K },
  ] as CashForecastItem[],
};
const base: CashForecastAssumptions = {
  month: "2026-03",
  weeks: 4,
  arDelay: 0,
  apDelay: 0,
  overdue: "firstWeek",
};

function figures(changes: Partial<CashForecastAssumptions> = {}, sources = ledger) {
  const outcome = cashForecast(sources, { ...base, ...changes });
  if (outcome.status !== "result") throw new Error("amount_range");
  return outcome.figures;
}
const table = (changes: Partial<CashForecastAssumptions> = {}) =>
  figures(changes).weeks.map((w) => [w.inflow / K, w.outflow / K, w.balance / K]);

describe("cashForecast over the task book's ledger", () => {
  it("use case 1: weeks, dates, the unscheduled credit and the lowest week", () => {
    const result = figures();
    expect(table()).toEqual([
      [35, 60, 25],
      [20, 0, 45],
      [0, 40, 5],
      [0, 0, 5],
    ]);
    expect(result.weeks[1]).toMatchObject({ from: "2026-03-08", to: "2026-03-14", net: 20 * K });
    expect(result.unscheduled).toEqual({ inflow: K, outflow: 0 });
    expect(result.claims).toEqual({
      gap: { kind: "none" },
      lowest: { week: 3, balance: 5 * K },
      omitted: "some",
    });
  });

  it("use case 2: an AR delay opens a one-week gap", () => {
    expect(table({ arDelay: 7 })[0]).toEqual([5, 60, -5]);
    expect(figures({ arDelay: 7 }).claims.gap).toEqual({
      kind: "some",
      firstWeek: 1,
      balance: -5 * K,
      weeks: 1,
    });
  });

  it("use case 3: excluded overdue items; a zero balance is no gap and ties take the first week", () => {
    const result = figures({ overdue: "exclude" });
    expect(result.excluded).toEqual({ inflow: 5 * K, outflow: 0 });
    expect(result.claims.gap).toEqual({ kind: "none" });
    expect(result.claims.lowest).toEqual({ week: 3, balance: 0 });
  });

  it("use cases 4–5: items past the horizon go to beyond", () => {
    expect(figures({ weeks: 2 }).beyond).toEqual({ inflow: 0, outflow: 40 * K });
    const delayed = figures({ apDelay: 14 });
    expect(delayed.beyond).toEqual({ inflow: 0, outflow: 40 * K });
    expect(delayed.claims.lowest).toEqual({ week: 3, balance: 45 * K });
  });

  it("use case 7: no sources forecast zeros with nothing omitted", () => {
    const result = figures({}, { cash: [], items: [] });
    expect(result.weeks.every((w) => w.balance === 0)).toBe(true);
    expect(result.claims).toEqual({
      gap: { kind: "none" },
      lowest: { week: 1, balance: 0 },
      omitted: "none",
    });
  });

  it("use case 9: any slot past ±99,999,999,999,999 minor units rejects the whole forecast (D1190)", () => {
    const max = Number(CASH_FORECAST_MAX_MINOR);
    const at = (amount: number) => ({ cash: [], items: [{ ...invoice("AR", 3, 0), amount }] });
    expect(cashForecast(at(max), base).status).toBe("result");
    expect(cashForecast(at(max + 1), base).status).toBe("amount_range");
    const twice = { cash: [], items: [invoice("AR", 3, 6e8), invoice("AR", 4, 6e8)] };
    expect(cashForecast(twice, base)).toEqual({ status: "amount_range" });
  });

  it("keeps every week balance equal to the opening plus the cumulative net", () => {
    for (const weeks of [1, 4, 13])
      for (const arDelay of [0, 3, 90]) {
        const result = figures({ weeks, arDelay });
        let balance = result.opening;
        for (const week of result.weeks) {
          balance += week.inflow - week.outflow;
          expect(week.balance).toBe(balance);
        }
        const flows = [...result.weeks, result.unscheduled, result.excluded, result.beyond];
        expect(flows.reduce((sum, row) => sum + row.inflow - row.outflow, 0)).toBe(-44 * K);
      }
  });
});

describe("cash forecast field rules", () => {
  const form = { month: "2026-03", weeks: "4", arDelay: "0", apDelay: "0", overdue: "firstWeek" };
  it("use case 6: out-of-range and non-integer values", () => {
    const issues = cashForecastIssues({
      ...form,
      weeks: "0",
      arDelay: "-1",
      apDelay: "91",
    } as never);
    expect(issues).toEqual([
      { field: "weeks", code: "out_of_range" },
      { field: "arDelay", code: "out_of_range" },
      { field: "apDelay", code: "out_of_range" },
    ]);
    expect(cashForecastIssues({ ...form, weeks: "14" } as never)).toEqual([
      { field: "weeks", code: "out_of_range" },
    ]);
    expect(cashForecastIssues({ ...form, weeks: "1.5" } as never)).toEqual([
      { field: "weeks", code: "invalid" },
    ]);
    expect(cashForecastIssues({ ...form, weeks: "8.0" } as never)[0]?.code).toBe("invalid");
    expect(cashForecastIssues({ ...form, month: "2026-13" } as never)[0]?.code).toBe("invalid");
  });

  it("accepts leading zeros and canonicalises them", () => {
    expect(cashForecastAssumptions({ ...form, weeks: "08" } as never)?.weeks).toBe(8);
  });
});
