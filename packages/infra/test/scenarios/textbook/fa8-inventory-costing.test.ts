// FAMA-20 (D958): FA-8 is listed as a calculator on the inventory costing page whose ✦ figures are
// the sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import { fa8Figures, fa8InventoryCosting as sample, textbookSample } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

it("FA-8 is a calculator on the inventory costing page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-8")).toEqual({
    id: "FA-8",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/inventory-costing",
    host: null,
    steps: [],
    figures: fa8Figures(sample),
  });
  expect(fa8Figures(sample)).toEqual([
    { key: "availableCost", value: "52000.00" },
    { key: "fifoCostOfGoodsSold", value: "39350.00" },
    { key: "weightedAverageCostOfGoodsSold", value: "39795.92" },
    { key: "movingAverageCostOfGoodsSold", value: "39500.69" },
    { key: "fifoGrossProfit", value: "13150.00" },
  ]);
});

it("FA-8's hand figures add up: opening and purchases, issues, FIFO layers", () => {
  const { inputs, expected } = sample;
  const purchases = inputs.movements.filter(({ kind }) => kind === "purchase");
  const issues = inputs.movements.filter(({ kind }) => kind === "issue");
  const quantity = (rows: typeof inputs.movements) =>
    rows.reduce((sum, row) => sum + BigInt(row.quantity), 0n);
  const bought = purchases.reduce(
    (sum, row) => sum + BigInt(row.quantity) * cents(row.unitCost),
    BigInt(inputs.openingQuantity) * cents(inputs.openingUnitCost),
  );
  expect(bought).toBe(cents(expected.available.cost));
  expect(BigInt(inputs.openingQuantity) + quantity(purchases)).toBe(
    BigInt(expected.available.quantity),
  );
  expect(quantity(issues)).toBe(BigInt(expected.issuedQuantity));
  const fifoIssued = expected.fifo.issues.reduce((sum, row) => sum + cents(row.cost), 0n);
  expect(fifoIssued).toBe(cents(expected.fifo.costOfGoodsSold));
  // 230 boxes left, all from 3/18's layer at 55.00.
  expect(BigInt(expected.endingQuantity) * 5_500n).toBe(cents(expected.fifo.endingInventory));
  expect(cents(expected.salesRevenue) - cents(expected.fifo.costOfGoodsSold)).toBe(
    cents(expected.fifo.grossProfit),
  );
});

it("FA-8 marks issues by an empty unit cost and quotes three textbooks", () => {
  for (const row of sample.inputs.movements) expect(row.unitCost === "").toBe(row.kind === "issue");
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "chuji-shiwu",
    "cpa-kuaiji",
  ]);
});
