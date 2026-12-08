// FAMA-31 (D1046): FA-13 is listed as a calculator on the consolidation-elimination page whose ✦
// figures are the sample's own hand-calculated constants, and those are the values the page shows
// for the sample. The full hand-calculated matrix, the whole-set refusals and the invariants live in
// the core tests (core/test/application/consolidation-elimination*.test.ts); this layer checks only
// the catalogue.
import { calculateConsolidationElimination } from "@erp/core/application";
import {
  fa13ConsolidationElimination as sample,
  fa13Figures,
  textbookSample,
} from "@erp/core/textbook";
import { expect, it } from "vitest";

it("FA-13 is a calculator on the consolidation page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-13")).toEqual({
    id: "FA-13",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/consolidation-elimination",
    host: null,
    steps: [],
    figures: fa13Figures(sample),
  });
  expect(fa13Figures(sample)).toEqual([
    { key: "goodwill", value: "1000000.00" },
    { key: "nciEnding", value: "2200000.00" },
    { key: "consolidatedNetIncome", value: "4380000.00" },
    { key: "attributableToParent", value: "4080000.00" },
  ]);
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "cpa-kuaiji",
  ]);
});

it("FA-13's listed figures are what the calculator shows for the sample's inputs", () => {
  const shown = calculateConsolidationElimination(sample.inputs) as Record<string, unknown>;
  for (const { key, value } of fa13Figures(sample)) expect(shown[key]).toBe(value);
});
