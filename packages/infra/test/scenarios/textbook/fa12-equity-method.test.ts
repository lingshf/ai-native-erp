// FAMA-30 (D1042): FA-12 is listed as a calculator on the equity-method page whose ✦ figures are the
// sample's own hand-calculated constants, and those are the values the page shows for the sample.
// The full hand-calculated matrix, the whole-set refusal and the invariants live in the core test
// (core/test/application/equity-method.test.ts); this layer checks only the catalogue.
import { calculateEquityMethod } from "@erp/core/application";
import { fa12EquityMethod as sample, fa12Figures, textbookSample } from "@erp/core/textbook";
import { expect, it } from "vitest";

it("FA-12 is a calculator on the equity-method page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-12")).toEqual({
    id: "FA-12",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/equity-method",
    host: null,
    steps: [],
    figures: fa12Figures(sample),
  });
  expect(fa12Figures(sample)).toEqual([
    { key: "shareOfFairValue", value: "3600000.00" },
    { key: "bargainGain", value: "600000.00" },
    { key: "endingCarrying", value: "4110000.00" },
    { key: "profitImpact", value: "1200000.00" },
  ]);
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "cpa-kuaiji",
  ]);
});

it("FA-12's listed figures are what the calculator shows for the sample's inputs", () => {
  const shown = calculateEquityMethod(sample.inputs) as Record<string, unknown>;
  for (const { key, value } of fa12Figures(sample)) expect(shown[key]).toBe(value);
});
