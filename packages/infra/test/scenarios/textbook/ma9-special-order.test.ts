// FAMA-19 (D945): MA-9 is listed as a calculator on the special order page whose ✦ figures are the
// sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import {
  ma9Contrasts,
  ma9Figures,
  ma9SpecialOrder as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

it("MA-9 is a calculator on the special order page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-9")).toEqual({
    id: "MA-9",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/special-order",
    host: null,
    steps: [],
    figures: ma9Figures(sample),
  });
  expect(ma9Figures(sample)).toEqual([
    { key: "displacedUnits", value: "600" },
    { key: "incrementalRevenue", value: "462000.00" },
    { key: "opportunityCost", value: "72000.00" },
    { key: "incrementalProfit", value: "-3000.00" },
    { key: "minimumPrice", value: "221.43" },
    { key: "profitWithoutOrder", value: "420000.00" },
    { key: "profitWithOrder", value: "417000.00" },
  ]);
});

it("MA-9's hand figures add up: incremental rows, opportunity cost and both profit columns", () => {
  const { inputs, expected } = sample;
  const { incremental, profit } = expected;
  const relevant = [
    incremental.variableCost,
    incremental.specificFixedCost,
    incremental.opportunityCost,
  ];
  const relevantCost = relevant.reduce((sum, cost) => sum + cents(cost), 0n);
  expect(cents(incremental.revenue) - relevantCost).toBe(cents(incremental.profit));
  const margin = cents(inputs.regularPrice) - cents(inputs.unitVariableCost);
  expect(BigInt(expected.displacedUnits) * margin).toBe(cents(incremental.opportunityCost));
  expect(cents(profit.withOrder) - cents(profit.withoutOrder)).toBe(cents(incremental.profit));
  expect(BigInt(inputs.regularUnits) * margin - cents(profit.fixedCost)).toBe(
    cents(profit.withoutOrder),
  );
});

it("MA-9's contrasts decide accept, indifferent and accept on a negative opportunity cost", () => {
  const { noDisplacement, indifferent, negativeMargin } = ma9Contrasts;
  expect(noDisplacement.expected).toMatchObject({ decision: "accept", displacedUnits: "0" });
  expect(indifferent.expected).toMatchObject({ decision: "indifferent", minimumPrice: "217.50" });
  expect(negativeMargin.expected).toMatchObject({
    decision: "accept",
    incremental: { opportunityCost: "-6000.00", profit: "75000.00" },
  });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
});
