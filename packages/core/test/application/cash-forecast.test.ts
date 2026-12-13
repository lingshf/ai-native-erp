// FG27-A (D1185 ①): the forecast service reads every open-item page at the cut-off, rereads once
// when the book moves mid-read, and rejects with 409 stale_snapshot when it moves twice.
import { CashForecastError } from "@erp/core/application";
import { cashForecastIn } from "../../src/application/cash-forecast.ts";
import { describe, expect, it } from "vitest";

const query = {
  company: "AI",
  month: "2026-03",
  weeks: "4",
  arDelay: "0",
  apDelay: "0",
  overdue: "firstWeek",
} as const;
const tools = {
  now: () => "2026-03-01T00:00:00.000Z",
  hash: (value: unknown) => JSON.stringify(value),
};

/** `stamps` are the report stamps read in turn (the last repeats). */
function stubRepo(stamps: readonly number[], pages = 1) {
  let read = 0;
  const calls = { reports: [] as unknown[] };
  const item = (page: number) => ({
    documentId: `D${page}`,
    currentVersion: 1,
    side: "AR",
    kind: "invoice",
    dueDate: "2026-03-04",
    remainingAccGrossMinor: 100,
  });
  const repo = {
    company: async () => ({ code: "AI" }),
    period: async () => ({ month: "2026-02" }),
    reportSnapshot: async () => stamps[Math.min(read++, stamps.length - 1)],
    tradeReportStamp: async () => "same",
    reportBalances: async () => [{ code: "1000", reportGroup: "cash", closing: 50 }],
    tradeReport: async (...args: unknown[]) => {
      calls.reports.push(args);
      const page = calls.reports.length;
      return { items: [item(page)], nextCursor: page % pages === 0 ? null : `c${page}` };
    },
  };
  const store = { read: (work: (r: unknown) => unknown) => work(repo) };
  return { store: store as never, calls };
}

describe("cash forecast service reads", () => {
  it("follows every cursor at the cut-off", async () => {
    const { store, calls } = stubRepo([0], 3);
    const result = await cashForecastIn(store, tools as never, query);
    expect(calls.reports).toHaveLength(3);
    expect(calls.reports[0]).toEqual(["AI", {}, "2026-02-28", "2026-02-28", { limit: 5_000 }]);
    expect(result.weeks[0]).toMatchObject({ inflow: 300, balance: 350 });
    expect(result.cutoff).toBe("2026-02-28");
  });

  it("rereads once when the book moves and rejects when it keeps moving", async () => {
    const moved = stubRepo([0, 1, 1]);
    expect((await cashForecastIn(moved.store, tools as never, query)).opening).toBe(50);
    expect(moved.calls.reports).toHaveLength(2);
    const moving = stubRepo([0, 1, 2, 3]);
    const rejection = await cashForecastIn(moving.store, tools as never, query).catch((e) => e);
    expect(rejection).toBeInstanceOf(CashForecastError);
    expect(rejection).toMatchObject({ statusCode: 409, reason: "stale_snapshot" });
    expect(moving.calls.reports).toHaveLength(2);
  });
});
