// FAMA-27 (D1017): MA-14 is listed as a calculator on the transfer-pricing page whose ✦ figures are
// the sample's own hand-calculated constants, and every case's money holds together by hand (exact
// cents): the lowest price, each price's two sides against the company, and the decisions.
import { expect, it } from "vitest";
import {
  ma14Contrasts,
  ma14Figures,
  ma14TransferPricing as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const valued = [["MA-14", sample] as const, ...Object.entries(ma14Contrasts)];

it("MA-14 is a calculator on the transfer-pricing page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-14")).toEqual({
    id: "MA-14",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/transfer-pricing",
    host: null,
    steps: [],
    figures: ma14Figures(sample),
  });
  expect(ma14Figures(sample)).toEqual([
    { key: "minimumPrice", value: "38.00" },
    { key: "maximumPrice", value: "50.00" },
    { key: "companyGain", value: "120000.00" },
    { key: "costPlusPrice", value: "52.50" },
  ]);
});

it.each(valued)("%s's hand figures add up in cents", (name, { inputs, expected }) => {
  const { range } = expected;
  expect(cents(range.minimumPrice)).toBe(
    cents(inputs.variableCost) + cents(range.opportunityCostPerUnit),
  );
  expect(range.maximumPrice).toBe(inputs.buyerOutsidePrice);
  expect(range.exists).toBe(cents(range.minimumPrice) <= cents(range.maximumPrice));
  for (const method of [expected.market, expected.costPlus, expected.negotiated]) {
    if (!method) continue;
    // Each shown value is rounded on its own: case 8's middle shows 2.50 + 2.50 against 4.99.
    const apart = name === "halfCent" && method === expected.negotiated ? 1n : 0n;
    expect(cents(method.sellerGain) + cents(method.buyerGain)).toBe(
      cents(range.companyGain) + apart,
    );
    expect(method.transfers).toBe(method.sellerAccepts && method.buyerAccepts);
    expect(method.goalConflict).toBe(range.companyEffect === "gain" && !method.transfers);
  }
  expect(expected.negotiated === null).toBe(!range.exists);
});

it("MA-14's sample and contrasts hold the task book's decisions (cases 1–8)", () => {
  const conflicts = [sample, ...Object.values(ma14Contrasts)].map(({ expected }) => [
    expected.market.goalConflict,
    expected.costPlus.goalConflict,
    expected.negotiated?.goalConflict ?? null,
  ]);
  expect(conflicts).toEqual([
    [false, true, false],
    [false, true, false],
    [false, false, false],
    [false, false, null],
    [false, false, false],
    [false, false, null],
    [false, true, false],
    [false, true, false],
    [false, false, false],
    [true, true, false],
  ]);
  expect(ma14Contrasts.noRange.expected.range).toMatchObject({
    exists: false,
    companyEffect: "loss",
  });
  expect(ma14Contrasts.hiddenLoss.expected.costPlus).toMatchObject({
    buyerGain: "0.00",
    buyerEffect: "loss",
  });
  expect(ma14Contrasts.hiddenGain.expected.costPlus).toMatchObject({
    buyerGain: "0.00",
    buyerEffect: "gain",
  });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
});
