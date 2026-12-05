// FAMA-16 (D935): FA-6 is listed as a calculator on the bank reconciliation page whose ✦ figures
// are the sample's own hand-calculated constants, and its rows hold together by hand.
import { expect, it } from "vitest";
import { fa6BankReconciliation as sample, fa6Figures, textbookSample } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const total = (items: readonly { amount: string }[]) =>
  items.reduce((sum, { amount }) => sum + cents(amount), 0n);

it("FA-6 is a calculator on the bank reconciliation page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-6")).toEqual({
    id: "FA-6",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/bank-reconciliation",
    host: null,
    steps: [],
    figures: fa6Figures(sample),
  });
  expect(fa6Figures(sample)).toEqual([
    { key: "bookBalance", value: "52000.00" },
    { key: "bookAdd", value: "12300.00" },
    { key: "bookLess", value: "2300.00" },
    { key: "bookAdjusted", value: "62000.00" },
    { key: "bankBalance", value: "60300.00" },
    { key: "bankAdd", value: "8000.00" },
    { key: "bankLess", value: "6300.00" },
    { key: "bankAdjusted", value: "62000.00" },
    { key: "difference", value: "0.00" },
  ]);
});

it("FA-6's hand rows add up to the tables and both sides adjust to the same balance", () => {
  const { inputs, expected } = sample;
  expect(total(inputs.bankCreditsNotBooked)).toBe(cents(expected.book.add));
  expect(total(inputs.bankDebitsNotBooked)).toBe(cents(expected.book.less));
  expect(total(inputs.depositsInTransit)).toBe(cents(expected.bank.add));
  expect(total(inputs.outstandingPayments)).toBe(cents(expected.bank.less));
  for (const side of [expected.book, expected.bank])
    expect(cents(side.balance) + cents(side.add) - cents(side.less)).toBe(cents(side.adjusted));
  expect(expected.book.adjusted).toBe(expected.bank.adjusted);
});

it("FA-3 and FA-4 open the ledger reports' cash flow view directly (D936)", () => {
  for (const id of ["FA-3", "FA-4"])
    expect(textbookSample(id)).toMatchObject({ route: "/ledger-reports", view: "cash-flow" });
});
