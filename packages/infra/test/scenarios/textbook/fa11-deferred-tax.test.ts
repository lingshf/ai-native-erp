// FAMA-28 (D1025): FA-11 is listed as a calculator on the deferred-tax page whose ✦ figures are the
// sample's own hand-calculated constants, and its differences, balances and journal hold together
// by hand (exact cents).
import { expect, it } from "vitest";
import {
  type DeferredTaxExpectation,
  type DeferredTaxSampleInputs,
  fa11Contrasts,
  fa11DeferredTax as sample,
  fa11Figures,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const sum = (values: readonly string[]) => values.reduce((total, v) => total + cents(v), 0n);
type Valued = { inputs: DeferredTaxSampleInputs; expected: DeferredTaxExpectation };
const valued = [sample, ...Object.values(fa11Contrasts)].filter(
  (scenario): scenario is Valued => scenario.expected.status === "ok",
);

it("FA-11 is a calculator on the deferred-tax page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-11")).toEqual({
    id: "FA-11",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/deferred-tax",
    host: null,
    steps: [],
    figures: fa11Figures(sample),
  });
  expect(fa11Figures(sample)).toEqual([
    { key: "taxableIncome", value: "1020000.00" },
    { key: "currentTax", value: "255000.00" },
    { key: "deferredTax", value: "-2500.00" },
    { key: "incomeTaxExpense", value: "252500.00" },
    { key: "netProfit", value: "747500.00" },
  ]);
});

it.each(valued)(
  "FA-11's hand figures add up step by step (rate $inputs.taxRate, profit $inputs.accountingProfit)",
  ({ inputs, expected }) => {
    const { items, deferredTaxAsset: asset, deferredTaxLiability: liability } = expected;
    const reversing =
      sum(items.map((row) => row.closingDifference)) -
      sum(items.map((row) => row.openingDifference));
    expect(
      cents(inputs.accountingProfit) +
        cents(inputs.nonDeductibleExpenses) -
        cents(inputs.exemptIncome) -
        reversing,
    ).toBe(cents(expected.taxableIncome));
    expect(sum(items.map((row) => row.closingAsset))).toBe(cents(asset.closing));
    expect(sum(items.map((row) => row.closingLiability))).toBe(cents(liability.closing));
    for (const side of [asset, liability])
      expect(cents(side.closing) - cents(side.opening)).toBe(cents(side.movement));
    expect(cents(liability.movement) - cents(asset.movement)).toBe(cents(expected.deferredTax));
    expect(cents(expected.currentTax) + cents(expected.deferredTax)).toBe(
      cents(expected.incomeTaxExpense),
    );
    expect(cents(inputs.accountingProfit) - cents(expected.incomeTaxExpense)).toBe(
      cents(expected.netProfit),
    );
    expect(sum(expected.journal.map((line) => line.debit))).toBe(
      sum(expected.journal.map((line) => line.credit)),
    );
  },
);

it("FA-11's contrasts refuse the tax loss, round and leave no rate; the references are the three textbooks", () => {
  const { taxLoss, rounding, accountingLoss, noDifferences } = fa11Contrasts;
  expect(taxLoss.expected).toEqual({
    status: "taxLoss",
    items: [
      {
        item: "fixedAsset",
        kind: "asset",
        openingDifference: "0.00",
        closingDifference: "50000.00",
      },
    ],
    taxableIncome: "-40000.00",
  });
  expect(rounding.expected).toMatchObject({
    reconciliation: { theoreticalExpense: "25.0025", roundingDifference: "-0.0025" },
  });
  expect(accountingLoss.expected).toMatchObject({ effectiveRate: null, netProfit: "-15000.00" });
  expect(noDifferences.expected).toMatchObject({ deferredTax: "0.00", deferredEffect: "zero" });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "chuji-shiwu",
    "cpa-kuaiji",
  ]);
});
