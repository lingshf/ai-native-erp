// FAMA-30 (D1042): FA-12 is listed as a calculator on the equity-method page whose ✦ figures are the
// sample's own hand-calculated constants; the public layer returns them key by key, and the
// roll-forward, components and journal hold together by hand (exact cents).
import { calculateEquityMethod } from "@erp/core/application";
import { expect, it } from "vitest";
import {
  type EquityMethodContrast,
  fa12Contrasts,
  fa12EquityMethod as sample,
  fa12Figures,
  fa12OutOfRange,
  fa12Widest,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const valued: readonly EquityMethodContrast[] = [
  sample,
  ...Object.values(fa12Contrasts),
  fa12Widest,
];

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
});

it.each(valued)(
  "FA-12's public layer equals the hand figures, which add up (cost $inputs.cost, income $inputs.investeeNetIncome)",
  ({ inputs, expected }) => {
    expect(calculateEquityMethod(inputs)).toEqual(expected);
    const { components, costMethod } = expected;
    expect(
      cents(components.cost) + cents(components.incomeAdjustment) + cents(components.oci),
    ).toBe(cents(expected.endingCarrying));
    expect(
      cents(expected.initialCarrying) + cents(expected.ociShare) - cents(expected.dividendShare),
    ).toBe(cents(expected.carryingBeforeIncome));
    expect(cents(expected.carryingBeforeIncome) + cents(expected.recognizedIncome)).toBe(
      cents(expected.endingCarrying),
    );
    expect(cents(expected.bargainGain) + cents(expected.recognizedIncome)).toBe(
      cents(expected.profitImpact),
    );
    expect(cents(costMethod.investmentIncome)).toBe(cents(expected.dividendShare));
    expect(cents(costMethod.carrying)).toBe(cents(inputs.cost));
  },
);

it("FA-12's case 5 is refused before income; the references are the two textbooks", () => {
  expect(calculateEquityMethod(fa12OutOfRange.inputs)).toStrictEqual({
    status: "invalid",
    issues: [{ path: [], code: "negative_before_income" }],
  });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "cpa-kuaiji",
  ]);
});
