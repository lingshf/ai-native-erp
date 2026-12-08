import Database from "better-sqlite3";
import { overdueDays } from "@erp/core/domain";
import { afterAll, describe, expect, it } from "vitest";

// AI-21 (D1038) AC6: `overdueDays` and the trade report projection's `days` column
// (CAST(julianday(day)-julianday(due_date) AS INTEGER), trade-reporting-projection.ts) agree.
const cases = [
  ["2026-03-10", "2026-03-10", 0],
  ["2026-03-10", "2026-03-09", 0],
  ["2026-03-10", "2026-03-11", 1],
  ["2026-08-30", "2026-09-02", 3],
  ["2026-12-31", "2027-01-01", 1],
  ["2028-02-28", "2028-03-01", 2],
  ["2027-02-28", "2027-03-01", 1],
] as const;
const db = new Database(":memory:");
afterAll(() => db.close());
const projected = db.prepare<[string, string], { days: number }>(
  "SELECT CAST(julianday(?)-julianday(?) AS INTEGER) days",
);

describe("overdueDays (AI-21, D1038)", () => {
  it("counts days past due while open, 0 up to and on the due day", () => {
    for (const [dueDate, day, days] of cases) expect(overdueDays(dueDate, day, "open")).toBe(days);
  });

  it("is the projection's day count, floored at 0 before the due day", () => {
    for (const [dueDate, day] of cases) {
      const row = projected.get(day, dueDate);
      expect(overdueDays(dueDate, day, "open")).toBe(Math.max(0, row?.days ?? Number.NaN));
    }
    expect(projected.get("2026-03-09", "2026-03-10")?.days).toBe(-1);
  });

  it("is null for a settled or cancelled item", () => {
    expect(overdueDays("2026-01-01", "2026-03-10", "settled")).toBeNull();
    expect(overdueDays("2026-01-01", "2026-03-10", "cancelled")).toBeNull();
  });
});
