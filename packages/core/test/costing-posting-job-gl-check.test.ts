// GL-COST-05 (D1087) AC1: the job costing general ledger check against the task's hand-computed
// sample (J1 sold 3,500.00, J2 finished 2,700.00, J3 in process 1,100.00; materials 4,100.00,
// labour 2,100.00, actual overhead 1,150.00, 50.00 under-applied). Every expected amount is a
// constant worked out by hand (D841), never produced by the code under test.
import { describe, expect, it } from "vitest";
import { type GlBalanceRow, jobGlCheck } from "../src/application/costing-posting-gl-check.ts";

const accounts = { workInProcess: "1410", rawMaterials: "1403", labour: "2211", overhead: "5101" };
const balance = (code: string, opening: number, closing: number): GlBalanceRow => ({
  code,
  opening,
  closing,
});
const line = (account: string, debit: string, credit: string) => ({ account, debit, credit });
/** §3: Dr WIP 1,100 / finished goods 2,700 / cost of sales 3,550; Cr 4,100 / 2,100 / 1,150. */
const lines = [
  line("1410", "1100.00", "0.00"),
  line("1420", "2700.00", "0.00"),
  line("5401", "3550.00", "0.00"),
  line("1403", "0.00", "4100.00"),
  line("2211", "0.00", "2100.00"),
  line("5101", "0.00", "1150.00"),
];
const row = (ledger: string, costing: string, difference: string) => ({
  ledger,
  costing,
  difference,
});
const transfer = (account: string, monthBalance: string, allocated: string, remaining: string) => ({
  account,
  monthBalance,
  allocated,
  remaining,
});
/** Case 1's month: raw materials Dr 5,000, labour Dr 2,100, overhead Dr 1,150, no WIP. */
const agreeing = [
  balance("1403", 0, 500_000),
  balance("2211", 0, 210_000),
  balance("5101", 0, 115_000),
];
const agreeingTransfers = [
  transfer("1403", "5000.00", "4100.00", "900.00"),
  transfer("2211", "2100.00", "2100.00", "0.00"),
  transfer("5101", "1150.00", "1150.00", "0.00"),
];
const check = (rows: readonly GlBalanceRow[]) => jobGlCheck(rows, lines, accounts, "1100.00");

describe("GL-COST-05 job costing check (AC1)", () => {
  it("case 1: agrees, with raw materials 900.00 left", () => {
    expect(check(agreeing)).toEqual({
      workInProcess: {
        account: "1410",
        opening: row("0.00", "0.00", "0.00"),
        afterPosting: row("1100.00", "1100.00", "0.00"),
      },
      transfers: agreeingTransfers,
    });
  });

  it("case 2: carries last month's 400.00 work in process into both rows", () => {
    expect(check([...agreeing, balance("1410", 40_000, 40_000)])).toEqual({
      workInProcess: {
        account: "1410",
        opening: row("400.00", "0.00", "400.00"),
        afterPosting: row("1500.00", "1100.00", "400.00"),
      },
      transfers: agreeingTransfers,
    });
  });

  it("case 3: leaves 50.00 on overhead debited 1,200.00, and -50.00 on 1,100.00", () => {
    const withOverhead = (closing: number) => [
      ...agreeing.slice(0, 2),
      balance("5101", 0, closing),
    ];
    expect(check(withOverhead(120_000)).transfers[2]).toEqual(
      transfer("5101", "1200.00", "1150.00", "50.00"),
    );
    expect(check(withOverhead(110_000)).transfers[2]).toEqual(
      transfer("5101", "1100.00", "1150.00", "-50.00"),
    );
    expect(check(withOverhead(120_000)).workInProcess.afterPosting).toEqual(
      row("1100.00", "1100.00", "0.00"),
    );
  });

  it("case 4: shows raw materials going 100.00 below zero", () => {
    expect(check([balance("1403", 0, 400_000), ...agreeing.slice(1)]).transfers).toEqual([
      transfer("1403", "4000.00", "4100.00", "-100.00"),
      ...agreeingTransfers.slice(1),
    ]);
  });

  it("case 5: moves only the after-posting row for a 300.00 credit this month", () => {
    expect(check([...agreeing, balance("1410", 0, -30_000)])).toEqual({
      workInProcess: {
        account: "1410",
        opening: row("0.00", "0.00", "0.00"),
        afterPosting: row("800.00", "1100.00", "-300.00"),
      },
      transfers: agreeingTransfers,
    });
  });

  it("keeps the transfers in raw materials, labour, overhead order with no balances", () => {
    expect(check([]).transfers.map((pool) => [pool.account, pool.remaining])).toEqual([
      ["1403", "-4100.00"],
      ["2211", "-2100.00"],
      ["5101", "-1150.00"],
    ]);
  });
});
