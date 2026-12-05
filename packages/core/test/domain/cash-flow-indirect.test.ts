// FAMA-11 (D902) AC2 and AC4: the indirect method equals the direct method's operating net whenever
// nothing is unclassified; otherwise the difference is exactly the operating lines of the
// unclassified vouchers, hand-summed per voucher here. A seeded generator keeps runs repeatable.
import { describe, expect, it } from "vitest";
import {
  buildCashFlow,
  buildIndirectCashFlow,
  cashFlowClassOf,
  classifyVoucher,
  defaultAccounts,
  type Account,
  type CashFlowLine,
  type CashFlowVoucher,
  type ReportRow,
} from "@erp/core/domain";

const template = defaultAccounts()[0] as Account;
/** A synthetic chart covering every class; only the investing P&L account sets its class. */
const chart: Account[] = (
  [
    ["1000", "ASSET", "cash"],
    ["1100", "ASSET", "receivables"],
    ["1500", "ASSET", "fixedAssets"],
    ["2100", "LIABILITY", "payables"],
    ["3000", "EQUITY", "capital"],
    ["4000", "REVENUE", "sales"],
    ["5000", "EXPENSE", "operatingExpense"],
    ["6100", "EXPENSE", "otherExpense", "investing"],
  ] as const
).map(([code, category, reportGroup, cashFlowClass]) => ({
  ...template,
  code,
  category,
  reportGroup,
  cashFlowClass,
}));
const [cash, receivables, fixedAssets, payables, capital, sales, expense, investingPnl] = chart.map(
  (account) => account.code,
);
const accounts = {
  cash,
  receivables,
  fixedAssets,
  payables,
  capital,
  sales,
  expense,
  investingPnl,
};
const pool = Object.values(accounts);

/** Rows summed from the vouchers. */
function rowsFrom(vouchers: readonly CashFlowVoucher[]): ReportRow[] {
  return chart.map((account) => {
    const lines = vouchers.flatMap((voucher) =>
      voucher.lines.filter((line) => line.account === account.code),
    );
    const debit = lines.reduce((total, line) => total + line.debit, 0);
    const credit = lines.reduce((total, line) => total + line.credit, 0);
    return {
      ...account,
      opening: 0,
      debit,
      credit,
      closing: debit - credit,
      yearNet: debit - credit,
    };
  });
}

/** Builds both methods the way `withCashFlow` does, from the vouchers alone. */
function bothMethods(vouchers: readonly CashFlowVoucher[]) {
  const rows = rowsFrom(vouchers);
  const classOf = cashFlowClassOf(rows);
  const touchesCash = (voucher: CashFlowVoucher) =>
    voucher.lines.some((line) => classOf(line.account) === "cash");
  const netIncome = rows
    .filter((row) => row.category === "REVENUE" || row.category === "EXPENSE")
    .reduce((total, row) => total + row.credit - row.debit, 0);
  const cashVouchers = vouchers.filter(touchesCash);
  const direct = buildCashFlow(rows, cashVouchers);
  const directOperating = direct.classes.find((row) => row.cashFlowClass === "operating")?.net ?? 0;
  const basis = { stage: "adjusted" as const, rows };
  return {
    classOf,
    touchesCash,
    direct,
    indirect: buildIndirectCashFlow(basis, cashVouchers, classOf, netIncome, directOperating),
  };
}

/** Mulberry32: a small fixed-seed generator so a failure can be replayed. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Two to five random lines on random accounts, balanced by one more line. */
function randomVoucher(random: () => number, n: number): CashFlowVoucher {
  const pick = () => pool[Math.floor(random() * pool.length)] as string;
  const lines: CashFlowLine[] = [];
  for (let i = 0, count = 2 + Math.floor(random() * 4); i < count; i++) {
    const amount = 1 + Math.floor(random() * 100_000);
    lines.push(
      random() < 0.5
        ? { account: pick(), debit: amount, credit: 0 }
        : { account: pick(), debit: 0, credit: amount },
    );
  }
  const gap = lines.reduce((total, line) => total + line.debit - line.credit, 0);
  if (gap !== 0)
    lines.push({ account: pick(), debit: Math.max(-gap, 0), credit: Math.max(gap, 0) });
  return {
    entryId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    sourceRef: `R-${n}`,
    date: "2026-01-31",
    lines,
  };
}

describe("indirect method identity (AC2)", () => {
  it("over 200 seeded groups, differs from the direct method by exactly the unclassified operating lines", () => {
    const random = seeded(20260131);
    const seen = { tied: 0, unclassified: 0, noCash: 0, cashBothSides: 0, investingPnl: 0 };
    for (let group = 0; group < 200; group++) {
      const vouchers = Array.from({ length: 1 + Math.floor(random() * 5) }, (_, n) =>
        randomVoucher(random, n),
      );
      const { classOf, touchesCash, direct, indirect } = bothMethods(vouchers);
      const operatingNetCredit = (lines: readonly CashFlowLine[]) =>
        lines
          .filter((line) => classOf(line.account) === "operating")
          .reduce((total, line) => total + line.credit - line.debit, 0);
      const unclassified = vouchers.filter(
        (voucher) => touchesCash(voucher) && "cashNet" in classifyVoucher(voucher.lines, classOf),
      );
      const expected = unclassified.reduce(
        (total, voucher) => total + operatingNetCredit(voucher.lines),
        0,
      );
      expect(indirect.difference, `group ${group}`).toBe(expected);
      expect(direct.unclassified.count).toBe(unclassified.length);
      if (unclassified.length === 0) seen.tied++;
      else seen.unclassified++;
      for (const { lines } of vouchers) {
        const cash = lines.filter((line) => line.account === accounts.cash);
        if (cash.length === 0) seen.noCash++;
        if (cash.some((line) => line.debit > 0) && cash.some((line) => line.credit > 0))
          seen.cashBothSides++;
        if (lines.some((line) => line.account === accounts.investingPnl)) seen.investingPnl++;
      }
    }
    for (const [kind, count] of Object.entries(seen)) expect(count, kind).toBeGreaterThan(0);
  });
});

describe("non-cash investing items leave operating cash flow unchanged (AC4)", () => {
  const voucher = (lines: CashFlowLine[]): CashFlowVoucher => ({
    entryId: "00000000-0000-4000-8000-000000000001",
    sourceRef: "NC-1",
    date: "2026-01-31",
    lines,
  });

  it("a credit purchase of equipment adds back the payable increase", () => {
    const { indirect } = bothMethods([
      voucher([
        { account: accounts.fixedAssets, debit: 50_000, credit: 0 },
        { account: accounts.payables, debit: 0, credit: 50_000 },
      ]),
    ]);
    expect(indirect).toMatchObject({
      netIncome: 0,
      nonCashAdjustments: -50_000,
      operating: 0,
      difference: 0,
    });
    expect(indirect.workingCapital).toEqual([{ reportGroup: "payables", change: 50_000 }]);
  });

  it("a non-cash disposal loss in an investing P&L account is taken out of net income", () => {
    const { indirect } = bothMethods([
      voucher([
        { account: accounts.investingPnl, debit: 8_000, credit: 0 },
        { account: accounts.fixedAssets, debit: 0, credit: 8_000 },
      ]),
    ]);
    expect(indirect).toMatchObject({
      netIncome: -8_000,
      nonOperatingPnl: -8_000,
      nonCashAdjustments: 0,
      workingCapital: [],
      operating: 0,
      difference: 0,
    });
  });
});
