// FAMA-24 (D992, D993): MA-12 is listed as a calculator on the product mix page whose ✦ figures are
// the sample's own hand-calculated constants, and every case's rows hold together by hand (exact
// cents): unit × quantity, hours, idle time, profit, the contrast and the signed difference.
import { expect, it } from "vitest";
import {
  ma12Contrasts,
  ma12Figures,
  ma12ProductMix as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);
const cases = [["MA-12", sample] as const, ...Object.entries(ma12Contrasts)];

it("MA-12 is a calculator on the product mix page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-12")).toEqual({
    id: "MA-12",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/product-mix",
    host: null,
    steps: [],
    figures: ma12Figures(sample),
  });
  expect(ma12Figures(sample)).toEqual([
    { key: "contribution", value: "22000.00" },
    { key: "profit", value: "10000.00" },
    { key: "extraHourContribution", value: "0.00" },
    { key: "byUnitContributionProfit", value: "5000.00" },
    { key: "difference", value: "5000.00" },
  ]);
});

it.each(cases)(
  "%s's hand figures add up row by row and in total",
  (_name, { inputs, expected }) => {
    const { products, totals, byUnitContribution: contrast } = expected;
    const units = inputs.products.map((input, index) => {
      const shown = products[index];
      const unit = cents(input.unitPrice) - cents(input.unitVariableCost);
      expect(shown?.label).toBe(input.label);
      expect(cents(shown?.unitContribution ?? "")).toBe(unit);
      expect(shown?.negativeMargin).toBe(unit <= 0n);
      const quantity = BigInt(shown?.quantity ?? -1);
      expect(quantity <= BigInt(input.maxDemand)).toBe(true);
      expect(shown?.demandMet).toBe(quantity === BigInt(input.maxDemand));
      expect(quantity * unit).toBe(cents(shown?.contribution ?? ""));
      expect(quantity * cents(input.resourcePerUnit)).toBe(cents(shown?.hoursUsed ?? ""));
      expect(BigInt(contrast.quantities[index] ?? -1) <= BigInt(input.maxDemand)).toBe(true);
      return unit;
    });
    const used = sum(products.map((row) => cents(row.hoursUsed)));
    expect(used).toBe(cents(totals.hoursUsed));
    expect(cents(inputs.capacity) - used).toBe(cents(totals.idleHours));
    const contribution = sum(products.map((row) => cents(row.contribution)));
    expect(contribution).toBe(cents(totals.contribution));
    expect(cents(inputs.fixedCosts)).toBe(cents(totals.fixedCosts));
    expect(contribution - cents(inputs.fixedCosts)).toBe(cents(totals.profit));
    const byUnit = sum(units.map((unit, index) => unit * BigInt(contrast.quantities[index] ?? 0)));
    expect(byUnit).toBe(cents(contrast.contribution));
    expect(byUnit - cents(inputs.fixedCosts)).toBe(cents(contrast.profit));
    expect(cents(totals.profit) - cents(contrast.profit)).toBe(cents(contrast.difference));
  },
);

it("MA-12's contrasts hold the task book's constants (cases 1, 2, 3, 3b, 4 and 5)", () => {
  const { allDemandMet, oneHourShort, negativeMargin, allMetWithNegative } = ma12Contrasts;
  const { rankingNotOptimal, approximationNotIncrement } = ma12Contrasts;
  expect(sample.expected.products.map(({ label, quantity }) => `${label} ${quantity}`)).toEqual([
    "A 台灯 240",
    "B 风扇 0",
    "C 插线板 500",
  ]);
  expect(allDemandMet.expected.totals).toMatchObject({
    idleHours: "1100.00",
    profit: "25000.00",
    nextContributionPerHour: null,
  });
  expect(allMetWithNegative.expected.totals).toEqual(allDemandMet.expected.totals);
  expect(allMetWithNegative.expected.products.at(-1)).toMatchObject({
    negativeMargin: true,
    quantity: 0,
    demandMet: false,
  });
  expect(oneHourShort.expected.totals).toMatchObject({
    idleHours: "1.50",
    extraHourContribution: "50.00",
  });
  expect(oneHourShort.expected.byUnitContribution.contribution).toBe("16970.00");
  expect(negativeMargin.expected.totals).toEqual(sample.expected.totals);
  expect(rankingNotOptimal.expected.byUnitContribution).toMatchObject({
    quantities: [0, 1],
    difference: "-2.00",
  });
  expect(approximationNotIncrement.expected.totals).toMatchObject({
    nextContributionPerHour: "3.00",
    extraHourContribution: "0.00",
  });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
});
