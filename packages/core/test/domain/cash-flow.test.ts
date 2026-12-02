// FAMA-04 (D843) acceptance 2–8: each class's inflow, outflow and net is checked separately, and
// the three counterexamples are listed rather than guessed.
import { describe, expect, it } from "vitest";
import {
  buildCashFlow,
  cashFlowCheck,
  type CashFlowLine,
  type CashFlowVoucher,
  type ReportGroup,
  type ReportRow,
  UNCLASSIFIED_LIST_LIMIT,
} from "../../src/domain/index.ts";

const chart: [string, ReportGroup, ("financing" | undefined)?][] = [
  ["1002", "cash"], // 银行存款甲
  ["1003", "cash"], // 银行存款乙
  ["1221", "otherAssets"], // 其他应收款
  ["1405", "inventory"], // 库存商品
  ["1601", "fixedAssets"], // 固定资产
  ["2001", "otherLiabilities", "financing"], // 短期借款，覆盖为筹资
  ["2241", "otherLiabilities"], // 其他应付款
  ["6001", "sales"], // 主营业务收入
  ["6602", "operatingExpense"], // 管理费用
];
function rows(cashChange: number): ReportRow[] {
  return chart.map(([code, reportGroup, cashFlowClass]) => ({
    code,
    name: code,
    category: "ASSET",
    reportGroup,
    normalSide: "DEBIT",
    purpose: "general",
    controlModule: null,
    contraOf: null,
    manualAllowed: true,
    active: true,
    revision: 1,
    ...(cashFlowClass ? { cashFlowClass } : {}),
    opening: 1000,
    debit: 0,
    credit: 0,
    closing: code === "1002" ? 1000 + cashChange : 1000,
    yearNet: 0,
  }));
}
const dr = (account: string, amount: number): CashFlowLine => ({
  account,
  debit: amount,
  credit: 0,
});
const cr = (account: string, amount: number): CashFlowLine => ({
  account,
  debit: 0,
  credit: amount,
});
let sequence = 0;
const voucher = (...lines: CashFlowLine[]): CashFlowVoucher => {
  sequence += 1;
  return {
    entryId: `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
    sourceRef: `JV-${sequence}`,
    date: "2026-01-31",
    lines,
  };
};
function statement(cashChange: number, ...vouchers: CashFlowVoucher[]) {
  const cashFlow = buildCashFlow(rows(cashChange), vouchers);
  const classes = Object.fromEntries(
    cashFlow.classes.map(({ cashFlowClass, inflow, outflow, net }) => [
      cashFlowClass,
      [inflow, outflow, net],
    ]),
  );
  return { cashFlow, classes, check: cashFlowCheck(cashFlow) };
}
const none = [0, 0, 0];

describe("FAMA-04 classified vouchers", () => {
  it("AC2: one-way vouchers count every non-cash line gross in its own class", () => {
    const { classes, check } = statement(
      -20,
      voucher(dr("1002", 100), cr("1221", 60), cr("6001", 40)),
      voucher(dr("1601", 100), dr("6602", 20), cr("1002", 120)),
    );
    expect(classes).toEqual({
      operating: [100, 20, 80],
      investing: [0, 100, -100],
      financing: none,
    });
    expect(check).toMatchObject({ left: -20, right: -20, pass: true });
  });
  it("AC3: an account override decides the class", () => {
    const { classes, check } = statement(5000, voucher(dr("1002", 5000), cr("2001", 5000)));
    expect(classes).toEqual({ operating: none, investing: none, financing: [5000, 0, 5000] });
    expect(check.pass).toBe(true);
  });
  it("AC4: a single-class voucher counts its cash net only; a transfer with a credit purchase none", () => {
    const { classes, check } = statement(
      70,
      voucher(dr("1002", 100), cr("1221", 100), dr("1405", 30), cr("1002", 30)),
      voucher(dr("1002", 100), cr("1003", 100), dr("6602", 50), cr("2241", 50)),
    );
    expect(classes).toEqual({ operating: [70, 0, 70], investing: none, financing: none });
    expect(check.pass).toBe(true);
  });
  it("AC8: a transfer between bank accounts is no flow", () => {
    const { classes, cashFlow } = statement(0, voucher(dr("1002", 1000), cr("1003", 1000)));
    expect(classes).toEqual({ operating: none, investing: none, financing: none });
    expect(cashFlow.unclassified.count).toBe(0);
  });
});

describe("FAMA-04 counterexamples are listed, never guessed", () => {
  it.each([
    [
      "AC5 receipt + cash equipment",
      [dr("1002", 100), cr("1221", 100), dr("1601", 100), cr("1002", 100)],
      0,
    ],
    [
      "AC6 transfer + credit equipment",
      [dr("1002", 100), cr("1003", 100), dr("1601", 100), cr("2241", 100)],
      0,
    ],
    [
      "AC7 cash and equipment on one side",
      [dr("1002", 100), dr("1601", 50), cr("6001", 100), cr("2241", 50)],
      100,
    ],
  ])("%s", (_, lines, cashNet) => {
    const listed = voucher(...lines);
    const sale = voucher(dr("1002", 40), cr("6001", 40));
    const { classes, cashFlow, check } = statement(cashNet + 40, listed, sale);
    expect(classes).toEqual({ operating: [40, 0, 40], investing: none, financing: none });
    expect(cashFlow.unclassified).toEqual({
      count: 1,
      cashNet,
      items: [
        { entryId: listed.entryId, sourceRef: listed.sourceRef, date: "2026-01-31", cashNet },
      ],
    });
    // The amounts tie, yet the check fails while a voucher is unclassified.
    expect(check).toMatchObject({ left: cashNet + 40, right: cashNet + 40, pass: false });
  });
  it("lists at most 100 vouchers while the count and cash net cover all of them", () => {
    const mixed = () => voucher(dr("1002", 100), cr("1221", 100), dr("1601", 99), cr("1002", 99));
    const all = Array.from({ length: UNCLASSIFIED_LIST_LIMIT + 1 }, mixed);
    const { unclassified } = statement(101, ...all).cashFlow;
    expect(unclassified.count).toBe(101);
    expect(unclassified.cashNet).toBe(101);
    expect(unclassified.items.map((item) => item.entryId)).toEqual(
      all.slice(0, 100).map((item) => item.entryId),
    );
  });
  it("rejects a voucher line on an account outside the report rows", () => {
    expect(() => statement(0, voucher(dr("1002", 1), cr("9999", 1)))).toThrow(
      expect.objectContaining({ code: "INVALID_INPUT" }),
    );
  });
});
