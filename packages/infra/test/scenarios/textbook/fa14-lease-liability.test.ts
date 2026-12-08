// FAMA-32 (D1047): FA-14 is listed as a calculator on the lease-liability page whose ✦ figures are
// the sample's own hand-calculated constants, and those are the values the page shows for the
// sample. The full hand-calculated matrix and the invariants live in the core test
// (core/test/application/lease-liability.test.ts); this layer checks the catalogue and that the
// public calculation equals the sample and contrasts 1–6 key by key, row by row.
import { calculateLeaseLiability } from "@erp/core/application";
import {
  fa14Contrasts,
  fa14Figures,
  fa14LeaseLiability as sample,
  textbookSample,
} from "@erp/core/textbook";
import { expect, it } from "vitest";

it("FA-14 is a calculator on the lease-liability page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-14")).toEqual({
    id: "FA-14",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/lease-liability",
    host: null,
    steps: [],
    figures: fa14Figures(sample),
  });
  expect(fa14Figures(sample)).toEqual([
    { key: "leaseLiability", value: "432947.67" },
    { key: "rightOfUseAsset", value: "442947.67" },
    { key: "totalInterest", value: "67052.33" },
  ]);
});

it("FA-14's listed figures are what the calculator shows for the sample's inputs", () => {
  const shown = calculateLeaseLiability(sample.inputs) as Record<string, unknown>;
  for (const { key, value } of fa14Figures(sample)) expect(shown[key]).toBe(value);
});

it.each([["sample", sample], ...Object.entries(fa14Contrasts)])(
  "the %s equals its hand-calculated result, every key and row",
  (_name, { inputs, expected }) => {
    expect(calculateLeaseLiability(inputs)).toStrictEqual(expected);
  },
);
