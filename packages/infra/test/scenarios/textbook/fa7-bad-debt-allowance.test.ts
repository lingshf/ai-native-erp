// FAMA-18 (D944): FA-7 is listed as a calculator on the bad debt allowance page whose ✦ figures
// are the sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import {
  fa7BadDebtAllowance as sample,
  fa7Figures,
  fa7ShownLossSum,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

it("FA-7 is a calculator on the bad debt allowance page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-7")).toEqual({
    id: "FA-7",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/bad-debt-allowance",
    host: null,
    steps: [],
    figures: fa7Figures(sample),
  });
  expect(fa7Figures(sample)).toEqual([
    { key: "totalReceivables", value: "281577.65" },
    { key: "requiredAllowance", value: "10205.78" },
    { key: "existingAllowance", value: "6800.00" },
    { key: "adjustment", value: "3405.78" },
    { key: "netReceivables", value: "271371.87" },
    { key: "allowanceRatio", value: "3.62" },
  ]);
});

it("FA-7's hand figures add up: balances, allowance less existing, net value", () => {
  const { inputs, expected } = sample;
  const balances = inputs.buckets.reduce((sum, bucket) => sum + cents(bucket.balance), 0n);
  expect(balances).toBe(cents(expected.totalReceivables));
  expect(cents(expected.requiredAllowance) - cents(expected.existingAllowance)).toBe(
    cents(expected.adjustment.amount),
  );
  expect(cents(expected.totalReceivables) - cents(expected.requiredAllowance)).toBe(
    cents(expected.netReceivables),
  );
  const shown = expected.buckets.reduce((sum, bucket) => sum + cents(bucket.estimatedLoss), 0n);
  expect(shown).toBe(cents(fa7ShownLossSum));
});

it("FA-7 takes loss rates that rise with age and quotes three textbooks", () => {
  const rates = sample.inputs.buckets.map((bucket) => Number(bucket.rate));
  expect(rates).toEqual([...rates].sort((a, b) => a - b));
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "chuji-shiwu",
    "cpa-kuaiji",
  ]);
});
