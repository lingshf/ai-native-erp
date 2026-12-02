import { describe, expect, it } from "vitest";
import { allocate, segmentColumns, type SegmentMovement } from "@erp/core/application";
import { ma3Allocation } from "@erp/core/textbook";

// FAMA-06 (D862): the largest-remainder split and the column set of the departmental P&L.
describe("allocate", () => {
  it("splits MA-3's 18,000 by headcount 4 : 5 exactly", () => {
    expect(allocate(1_800_000n, [4n, 5n])).toEqual([800_000n, 1_000_000n]);
  });
  it("gives a tied remainder to the last row (10,000 at 1 : 1 : 1)", () => {
    const shares = allocate(1_000_000n, [1n, 1n, 1n]).map((fen) => (Number(fen) / 100).toFixed(2));
    expect(shares).toEqual(ma3Allocation.rounding.shares);
  });
  it("hands the units left by flooring to the largest remainders first", () => {
    // 100 × 1/6 = 16.67, × 2/6 = 33.33, × 3/6 = 50: one unit to the first row.
    expect(allocate(100n, [1n, 2n, 3n])).toEqual([17n, 33n, 50n]);
    // Two units left, three equal remainders: the last two rows take them.
    expect(allocate(5n, [1n, 1n, 1n])).toEqual([1n, 2n, 2n]);
  });
  it("always sums to the total", () => {
    const shares = allocate(1_234_567n, [3n, 7n, 11n, 13n]);
    expect(shares.reduce((a, b) => a + b, 0n)).toBe(1_234_567n);
  });
  it("refuses weights that are not positive", () => {
    expect(() => allocate(100n, [1n, 0n])).toThrow(RangeError);
  });
});

const value = (code: string, active = true) =>
  ({
    kind: "value",
    dimension: "DEPT",
    code,
    name: `${code} name`,
    revision: 1,
    active,
    from: "2026-01-01",
    to: "2026-12-31",
  }) as const;
const move = (
  value: string | null,
  category: SegmentMovement["category"],
  debitMinor: bigint,
  creditMinor = 0n,
): SegmentMovement => ({ value, category, debitMinor, creditMinor });

describe("segmentColumns", () => {
  it("lists active values and moved inactive ones by code, with lines lacking the value apart", () => {
    const { columns, unassigned } = segmentColumns(
      [value("SALES"), value("ADMIN"), value("OLD", false), value("IDLE", false)],
      [
        move("OLD", "EXPENSE", 500n),
        move("SALES", "REVENUE", 100n, 3_000n),
        move(null, "EXPENSE", 70n, 20n),
        move("GONE", "REVENUE", 0n, 40n),
      ],
    );
    expect(columns).toEqual([
      { code: "ADMIN", name: "ADMIN name", active: true, revenue: 0n, expense: 0n },
      { code: "GONE", name: "GONE", active: false, revenue: 40n, expense: 0n },
      { code: "OLD", name: "OLD name", active: false, revenue: 0n, expense: 500n },
      { code: "SALES", name: "SALES name", active: true, revenue: 2_900n, expense: 0n },
    ]);
    expect(unassigned).toEqual({ revenue: 0n, expense: 50n });
  });
});
