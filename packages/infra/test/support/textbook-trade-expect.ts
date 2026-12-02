// FAMA-05 (D859): compares a posted merchandising sample with its hand-calculated constants
// (FAMA §4 FA-2), never with values read back from the system.
import { expect } from "vitest";
import type { TradeCycleScenario } from "@erp/core/textbook";
import { expectTrial } from "./textbook-expect.ts";
import { type Body, type Call, minor, trialReport } from "./textbook-http.ts";

type Amount = (value: string) => number;
const sumOf = (rows: Body[], group: string) =>
  rows
    .filter((row) => row.reportGroup === group)
    .reduce((total, row) => total + row.normalBalance, 0);

/** Profit, inventory value, VAT, bank and the balance sheet from the adjusted trial. */
function expectLedger(report: Body, sample: TradeCycleScenario, amount: Amount) {
  const { expected, accountMap: map } = sample;
  expectTrial(report, expected.adjusted, amount);
  const rows: Body[] = report.trial.rows;
  const balance = (code: string) => rows.find((row) => row.code === code)?.normalBalance;
  expect(report.income.month).toEqual({
    revenue: amount(expected.netSales),
    expense: amount(expected.costOfSales),
    profit: amount(expected.netProfit),
  });
  expect(sumOf(rows, "sales") - sumOf(rows, "costOfSales")).toBe(amount(expected.grossProfit));
  expect(balance(map.库存商品)).toBe(amount(expected.inventory.value));
  expect(balance(map.银行存款)).toBe(amount(expected.bank));
  const input = balance(map.应交税费_进项税额);
  const output = balance(map.应交税费_销项税额);
  expect({ input, output, payable: output - input }).toEqual({
    input: amount(expected.vat.input),
    output: amount(expected.vat.output),
    payable: amount(expected.vat.payable),
  });
  const { balanceSheet: sheet } = expected;
  expect(report.balanceSheet).toMatchObject({
    assets: amount(sheet.assets),
    liabilities: amount(sheet.liabilities),
    equity: amount(sheet.equity),
  });
}

/** AP has no open item; AR's only item is the expected invoice, aged per cutoff. */
async function expectOpenItems(
  call: Call,
  company: string,
  sample: TradeCycleScenario,
  items: ReadonlyMap<string, string>,
) {
  const amount: Amount = (value) => minor(value, sample.company.scale);
  const { openItems, ageing } = sample.expected;
  for (const cutoff of ageing) {
    const url = `/api/v1/trade/reports/open-items?company=${company}&month=${cutoff.month}`;
    const report = await call("GET", url);
    expect(report.asOf).toBe(cutoff.asOf);
    const open = (side: string) => report.items.filter((item: Body) => item.side === side);
    expect(open("AP")).toEqual(openItems.AP);
    expect(
      open("AR").map((item: Body) => ({
        documentId: item.documentId,
        remaining: item.remainingGrossMinor,
        bucket: item.ageingBucket,
        overdueDays: item.overdueDays,
      })),
    ).toEqual(
      openItems.AR.map((item) => ({
        documentId: items.get(item.invoice),
        remaining: amount(item.remaining),
        bucket: cutoff.bucket,
        overdueDays: cutoff.overdueDays,
      })),
    );
    expect(report.totals).toEqual([
      expect.objectContaining({
        invoiceGrossMinor: amount(openItems.AR[0]?.remaining ?? "0"),
        [cutoff.bucket]: amount(openItems.AR[0]?.remaining ?? "0"),
      }),
    ]);
  }
}

/** Each control account's GL balance equals its subledger (open items) and the constant. */
async function expectControlAccounts(call: Call, company: string, sample: TradeCycleScenario) {
  const amount: Amount = (value) => minor(value, sample.company.scale);
  const { month } = sample.company;
  const report = await call(
    "GET",
    `/api/v1/trade/reports/reconciliation?company=${company}&month=${month}`,
  );
  // The report is debit minus credit; `0 - x` keeps a zero credit balance at +0.
  const signed = (code: string, value: string) =>
    sample.accounts.find((account) => account.code === code)?.normalSide === "CREDIT"
      ? 0 - amount(value)
      : amount(value);
  for (const [code, value] of Object.entries(sample.expected.controlBalances)) {
    const row = report.rows.find((candidate: Body) => candidate.account === code);
    expect(row, code).toMatchObject({
      glMinor: signed(code, value),
      subledgerMinor: signed(code, value),
      differenceMinor: 0,
    });
  }
}

/**
 * With every step of `sample` posted for `company` (open items `items` by step): the adjusted
 * trial, statements, inventory, VAT, open items, ageing and control accounts equal the constants.
 */
export async function expectTradeResults(
  call: Call,
  company: string,
  sample: TradeCycleScenario,
  items: ReadonlyMap<string, string>,
) {
  const { month, scale } = sample.company;
  const amount: Amount = (value) => minor(value, scale);
  expectLedger(await trialReport(call, company, month, "adjusted"), sample, amount);
  const { product, expected } = sample;
  const stock = await call(
    "GET",
    `/api/v1/trade/inventory/${product.code}?company=${company}&asOf=${expected.ageing[0]?.asOf}`,
  );
  expect(stock).toMatchObject({
    quantityMicros: Number(expected.inventory.quantity) * 1_000_000,
    valueMinor: amount(expected.inventory.value),
  });
  await expectOpenItems(call, company, sample, items);
  await expectControlAccounts(call, company, sample);
}
