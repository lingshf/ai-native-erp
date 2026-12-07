// FAMA-22 (D979): FA-9 is listed as a calculator on the inventory write-down page whose ✦ figures
// are the sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import {
  fa9Contrasts,
  fa9Figures,
  fa9InventoryWriteDown as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const sum = (values: readonly string[]) =>
  values.reduce((total, value) => total + cents(value), 0n);

it("FA-9 is a calculator on the inventory write-down page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-9")).toEqual({
    id: "FA-9",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/inventory-write-down",
    host: null,
    steps: [],
    figures: fa9Figures(sample),
  });
  expect(fa9Figures(sample)).toEqual([
    { key: "cost", value: "109000.00" },
    { key: "netRealizableValue", value: "111063.55" },
    { key: "requiredAllowance", value: "7836.45" },
    { key: "existingAllowance", value: "5000.00" },
    { key: "adjustment", value: "2836.45" },
    { key: "carryingAmount", value: "101163.55" },
    { key: "aggregateShortfall", value: "0.00" },
  ]);
});

it("FA-9's hand figures add up item by item and in total", () => {
  const { inputs, expected } = sample;
  for (const [at, row] of inputs.items.entries()) {
    const shown = expected.items[at];
    const nrv = cents(row.sellingPrice) - cents(row.costToComplete) - cents(row.sellingCosts);
    expect(cents(shown?.netRealizableValue ?? "")).toBe(nrv);
    expect(cents(row.cost) - cents(shown?.requiredAllowance ?? "")).toBe(
      cents(shown?.carryingAmount ?? ""),
    );
  }
  const { totals } = expected;
  expect(sum(inputs.items.map((row) => row.cost))).toBe(cents(totals.cost));
  expect(sum(expected.items.map((row) => row.requiredAllowance))).toBe(
    cents(totals.requiredAllowance),
  );
  expect(cents(totals.requiredAllowance) - cents(totals.existingAllowance)).toBe(
    cents(totals.adjustment.amount),
  );
});

it("FA-9's negative contrast stops at cost and quotes three textbooks", () => {
  const damaged = fa9Contrasts.nrvBelowZero.expected.items[3];
  expect(damaged).toMatchObject({ requiredAllowance: "5000.00", nrvBelowZero: true });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "chuji-shiwu",
    "cpa-kuaiji",
  ]);
});
