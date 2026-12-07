// FAMA-23 (D980): MA-11 is listed as a calculator on the keep-or-drop page whose ✦ figures are the
// sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import {
  ma11Contrasts,
  ma11Figures,
  ma11KeepOrDrop as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const cases = [sample, ...Object.values(ma11Contrasts)];

it("MA-11 is a calculator on the keep-or-drop page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-11")).toEqual({
    id: "MA-11",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/keep-or-drop",
    host: null,
    steps: [],
    figures: ma11Figures(sample),
  });
  expect(ma11Figures(sample)).toEqual([
    { key: "contributionMargin", value: "146562.50" },
    { key: "segmentMargin", value: "50562.50" },
    { key: "operatingProfit", value: "-24437.50" },
    { key: "change", value: "-50562.50" },
    { key: "keepCompanyProfit", value: "161562.50" },
    { key: "dropCompanyProfit", value: "111000.00" },
  ]);
});

it.each(cases)(
  "MA-11's hand figures add up, and drop − keep is the change ($expected.decision)",
  ({ inputs, expected }) => {
    const { product, companyProfit } = expected;
    const margin = cents(inputs.revenue) - cents(inputs.variableCost);
    expect(margin).toBe(cents(product.contributionMargin));
    const segment = margin - cents(inputs.avoidableFixedCost);
    expect(segment).toBe(cents(product.segmentMargin));
    expect(segment - cents(inputs.allocatedFixedCost)).toBe(cents(product.operatingProfit));
    expect(cents(inputs.alternativeIncome) - segment).toBe(cents(expected.change));
    const others = cents(inputs.otherProductsProfit);
    expect(others + cents(product.operatingProfit)).toBe(cents(companyProfit.keep));
    const dropped = others - cents(inputs.allocatedFixedCost) + cents(inputs.alternativeIncome);
    expect(dropped).toBe(cents(companyProfit.drop));
    expect(cents(companyProfit.drop) - cents(companyProfit.keep)).toBe(cents(expected.change));
  },
);

it("MA-11's contrasts decide drop, indifferent and drop; the references are the three textbooks", () => {
  const { rentOut, indifferent, negativeSegment } = ma11Contrasts;
  expect(rentOut.expected).toMatchObject({ decision: "drop", change: "9437.50" });
  expect(indifferent.expected).toMatchObject({ decision: "indifferent", change: "0.00" });
  expect(negativeSegment.expected).toMatchObject({
    decision: "drop",
    change: "13437.50",
    product: { segmentMargin: "-13437.50" },
  });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
});
