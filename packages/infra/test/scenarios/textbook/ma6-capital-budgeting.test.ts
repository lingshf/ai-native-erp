// FAMA-13 (D904): MA-6 is listed as a calculator on the capital budgeting page whose ✦ figures are
// the sample's own hand-calculated constants, and its rows hold together by hand.
import { expect, it } from "vitest";
import { ma6CapitalBudgeting as sample, ma6Figures, textbookSample } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

it("MA-6 is a calculator on the capital budgeting page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-6")).toEqual({
    id: "MA-6",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/capital-budgeting",
    host: null,
    steps: [],
    figures: ma6Figures(sample),
  });
  expect(ma6Figures(sample)).toEqual([
    { key: "presentValueTotal", value: "119932.82" },
    { key: "npv", value: "19932.82" },
    { key: "profitabilityIndex", value: "1.1993" },
    { key: "payback", value: "3.33" },
    { key: "discountedPayback", value: "4.20" },
    { key: "irr", value: "17.23" },
  ]);
});

it("MA-6's hand rows agree with each other at the layer each one is stated in", () => {
  const { inputs, expected } = sample;
  // Cash flows are exact: each cumulative is the previous one plus the year.
  let cumulative = -cents(`${inputs.initialInvestment}.00`);
  for (const row of expected.years) {
    cumulative += cents(row.cashFlow);
    expect(cents(row.cumulativeCashFlow)).toBe(cumulative);
  }
  // Display layer: the shown present values add up one cent below the total rounded once.
  const shown = expected.years.reduce((total, row) => total + cents(row.presentValue), 0n);
  expect(shown).toBe(cents(expected.shownPresentValueSum));
  expect(cents(expected.presentValueTotal) - shown).toBe(1n);
  expect(cents(expected.roundedRowsNpv)).toBe(shown - cents(`${inputs.initialInvestment}.00`));
  expect(expected.years.at(-1)?.cumulativePresentValue).toBe(expected.npv);
});
