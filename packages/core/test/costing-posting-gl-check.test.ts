// GL-COST-04 (D1078) AC1–AC2: the general ledger check against hand-computed balances. Every
// expected amount is a constant worked out by hand (D841), never produced by the code under test.
import { describe, expect, it } from "vitest";
import {
  activityGlCheck,
  type GlBalanceRow,
  processGlCheck,
} from "../src/application/costing-posting-gl-check.ts";

const balance = (code: string, opening: number, closing: number): GlBalanceRow => ({
  code,
  opening,
  closing,
});
const line = (account: string, debit: string, credit: string) => ({ account, debit, credit });
/** MA-8 FIFO: work in process debited 5,320.00 (materials and conversion, less completed). */
const processLines = [
  line("1420", "18000.00", "0.00"),
  line("1410", "0.00", "18000.00"),
  line("1410", "12000.00", "0.00"),
  line("1403", "0.00", "12000.00"),
  line("1410", "11320.00", "0.00"),
  line("5101", "0.00", "11320.00"),
];
const figures = { openingWip: "5480.00", postedEndingWip: "10800.00" };
const row = (ledger: string, costing: string, difference: string) => ({
  ledger,
  costing,
  difference,
});

describe("GL-COST-04 process costing check (AC1)", () => {
  it("agrees when the opening was posted last month", () => {
    const rows = [balance("1410", 548_000, 548_000), balance("1403", -548_000, -548_000)];
    expect(processGlCheck(rows, processLines, "1410", figures)).toEqual({
      account: "1410",
      opening: row("5480.00", "5480.00", "0.00"),
      afterPosting: row("10800.00", "10800.00", "0.00"),
    });
  });

  it("carries a 500.00 extra opening debit into both rows", () => {
    const rows = [balance("1410", 598_000, 598_000)];
    expect(processGlCheck(rows, processLines, "1410", figures)).toEqual({
      account: "1410",
      opening: row("5980.00", "5480.00", "500.00"),
      afterPosting: row("11300.00", "10800.00", "500.00"),
    });
  });

  it("moves only the after-posting row for a 300.00 credit this month", () => {
    const rows = [balance("1410", 548_000, 518_000)];
    expect(processGlCheck(rows, processLines, "1410", figures)).toEqual({
      account: "1410",
      opening: row("5480.00", "5480.00", "0.00"),
      afterPosting: row("10500.00", "10800.00", "-300.00"),
    });
  });

  it("counts a missing account as zero", () => {
    expect(processGlCheck([], processLines, "1410", figures)).toEqual({
      account: "1410",
      opening: row("0.00", "5480.00", "-5480.00"),
      afterPosting: row("5320.00", "10800.00", "-5480.00"),
    });
  });
});

describe("GL-COST-04 activity costing check (AC2)", () => {
  const activityLines = [
    line("1410", "100000.00", "0.00"),
    line("5101", "0.00", "30000.00"),
    line("5401", "0.00", "20000.00"),
    line("5101", "0.00", "50000.00"),
  ];
  const pool = (account: string, monthBalance: string, allocated: string, remaining: string) => ({
    account,
    monthBalance,
    allocated,
    remaining,
  });

  it("nets each distinct pool once, summing shared ones, in first-occurrence order", () => {
    const rows = [balance("5101", 0, 8_000_000), balance("5401", 0, 2_000_000)];
    expect(activityGlCheck(rows, activityLines, ["5101", "5401", "5101"])).toEqual({
      pools: [
        pool("5101", "80000.00", "80000.00", "0.00"),
        pool("5401", "20000.00", "20000.00", "0.00"),
      ],
    });
  });

  it("leaves 200.00 on a pool debited 200.00 more than it allocates", () => {
    const rows = [balance("5101", 0, 8_000_000), balance("5401", 0, 2_020_000)];
    expect(activityGlCheck(rows, activityLines, ["5401", "5101", "5401"])).toEqual({
      pools: [
        pool("5401", "20200.00", "20000.00", "200.00"),
        pool("5101", "80000.00", "80000.00", "0.00"),
      ],
    });
  });

  it("shows an over-allocation as a negative remainder", () => {
    expect(activityGlCheck([], activityLines.slice(0, 2), ["5101"])).toEqual({
      pools: [pool("5101", "0.00", "30000.00", "-30000.00")],
    });
  });
});

describe("GL-COST-04 amounts beyond Number.MAX_SAFE_INTEGER minor units", () => {
  const maxSafe = Number.MAX_SAFE_INTEGER;

  it("adds 0.02 to a 90071992547409.91 balance without rounding", () => {
    const lines = [line("1410", "0.02", "0.00"), line("1403", "0.00", "0.02")];
    const wip = { openingWip: "90071992547409.91", postedEndingWip: "90071992547409.93" };
    expect(processGlCheck([balance("1410", maxSafe, maxSafe)], lines, "1410", wip)).toEqual({
      account: "1410",
      opening: row("90071992547409.91", "90071992547409.91", "0.00"),
      afterPosting: row("90071992547409.93", "90071992547409.93", "0.00"),
    });
  });

  it("leaves -90071992547409.93 on a -90071992547409.91 pool that allocates 0.02", () => {
    const lines = [line("1410", "0.02", "0.00"), line("5101", "0.00", "0.02")];
    expect(activityGlCheck([balance("5101", 0, -maxSafe)], lines, ["5101"])).toEqual({
      pools: [
        {
          account: "5101",
          monthBalance: "-90071992547409.91",
          allocated: "0.02",
          remaining: "-90071992547409.93",
        },
      ],
    });
  });
});
