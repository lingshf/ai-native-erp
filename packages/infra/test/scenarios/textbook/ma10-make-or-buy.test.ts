// FAMA-21 (D959): MA-10 is listed as a calculator on the make-or-buy page whose ✦ figures are the
// sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import {
  ma10Contrasts,
  ma10Figures,
  ma10MakeOrBuy as sample,
  ma10MaximumPriceLayers,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

it("MA-10 is a calculator on the make-or-buy page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-10")).toEqual({
    id: "MA-10",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/make-or-buy",
    host: null,
    steps: [],
    figures: ma10Figures(sample),
  });
  expect(ma10Figures(sample)).toEqual([
    { key: "makeRelevantCost", value: "878500.00" },
    { key: "purchaseCost", value: "858000.00" },
    { key: "opportunityCost", value: "30000.00" },
    { key: "difference", value: "-20500.00" },
    { key: "maximumPurchasePrice", value: "79.86" },
    { key: "fullUnitCost", value: "91.32" },
  ]);
});

it("MA-10's hand figures add up: relevant costs, difference and the full cost", () => {
  const { inputs, expected } = sample;
  const { make, fullCost } = expected;
  const units = BigInt(inputs.requiredUnits);
  const unitVariable = [inputs.directMaterials, inputs.directLabor, inputs.variableOverhead];
  const variable = units * unitVariable.reduce((sum, cost) => sum + cents(cost), 0n);
  expect(variable).toBe(cents(make.variableCost));
  const relevant = variable + cents(make.avoidableFixedCost) + cents(make.opportunityCost);
  expect(relevant).toBe(cents(make.relevantCost));
  expect(units * cents(inputs.purchasePrice)).toBe(cents(expected.buy.purchaseCost));
  expect(cents(expected.buy.purchaseCost) - relevant).toBe(cents(expected.difference));
  const full = variable + cents(make.avoidableFixedCost) + cents(fullCost.allocatedFixedCost);
  expect(full).toBe(cents(fullCost.total));
});

it("MA-10's two layers: 79.86 × 11,000 = 878,460.00 ≠ 878,500.00", () => {
  // Shown layer times the units, against the exact relevant cost.
  const shown = cents(sample.expected.maximumPurchasePrice) * 11000n;
  expect(shown).toBe(cents(ma10MaximumPriceLayers.shownPriceTimesUnits));
  expect(shown).not.toBe(cents(ma10MaximumPriceLayers.exactRelevantCost));
});

it("MA-10's contrasts decide make and indifferent; the references are the three textbooks", () => {
  const { noRental, indifferent } = ma10Contrasts;
  expect(noRental.expected).toMatchObject({
    decision: "make",
    difference: "9500.00",
    fullCost: { unitCost: "91.32" },
  });
  expect(indifferent.expected).toMatchObject({ decision: "indifferent", difference: "0.00" });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
});
