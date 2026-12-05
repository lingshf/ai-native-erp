// FAMA-15 (D923): MA-7 is listed as a calculator on the activity costing page whose ✦ figures are
// the sample's own hand-calculated constants, and its rows hold together by hand.
import { expect, it } from "vitest";
import { ma7ActivityCosting as sample, ma7Figures, textbookSample } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const sum = (values: readonly string[]) =>
  values.reduce((total, value) => total + cents(value), 0n);

it("MA-7 is a calculator on the activity costing page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-7")).toEqual({
    id: "MA-7",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/activity-costing",
    host: null,
    steps: [],
    figures: ma7Figures(sample),
  });
  expect(ma7Figures(sample)).toEqual([
    { key: "setupRate", value: "1000.00" },
    { key: "inspectionRate", value: "200.00" },
    { key: "machineRate", value: "10.00" },
    { key: "traditionalRate", value: "20.00" },
    { key: "productAAbcUnitCost", value: "128.00" },
    { key: "productATraditionalUnitCost", value: "150.00" },
    { key: "productADifference", value: "-22.00" },
    { key: "productBAbcUnitCost", value: "360.00" },
    { key: "productBTraditionalUnitCost", value: "250.00" },
    { key: "productBDifference", value: "110.00" },
  ]);
});

it("MA-7's hand rows agree with each other and with the activity costs", () => {
  const { inputs, expected, totalCost } = sample;
  // Both methods allocate the whole 100,000.00, which is the activities' cost added up.
  expect(sum(inputs.activities.map(({ cost }) => `${cost}.00`))).toBe(cents(totalCost));
  expect(sum(expected.products.map(({ abcOverhead }) => abcOverhead))).toBe(cents(totalCost));
  expect(sum(expected.products.map(({ traditional }) => traditional.overhead))).toBe(
    cents(totalCost),
  );
  expected.products.forEach((product, at) => {
    const direct = cents(`${inputs.products[at]!.unitDirectCost}.00`);
    expect(cents(product.abcUnitCost)).toBe(direct + cents(product.abcUnitOverhead));
    expect(cents(product.traditional.unitCost)).toBe(
      direct + cents(product.traditional.unitOverhead),
    );
    expect(cents(product.traditional.difference)).toBe(
      cents(product.abcUnitCost) - cents(product.traditional.unitCost),
    );
  });
});
