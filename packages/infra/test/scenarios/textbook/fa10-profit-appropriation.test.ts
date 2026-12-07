// FAMA-25 (D994): FA-10 is listed as a calculator on the profit-appropriation page whose ✦ figures are
// the sample's own hand-calculated constants, and its steps and entries hold together by hand (exact
// cents).
import { expect, it } from "vitest";
import {
  fa10Contrasts,
  fa10Figures,
  fa10ProfitAppropriation as sample,
  type ProfitAppropriationExpectation,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const valued = [sample, ...Object.values(fa10Contrasts)].filter(
  (scenario): scenario is typeof sample => scenario.expected.status === "value",
);

it("FA-10 is a calculator on the profit-appropriation page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-10")).toEqual({
    id: "FA-10",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/profit-appropriation",
    host: null,
    steps: [],
    figures: fa10Figures(sample),
  });
  expect(fa10Figures(sample)).toEqual([
    { key: "lossRecovered", value: "20000.00" },
    { key: "appropriationBase", value: "130000.00" },
    { key: "statutoryReserve", value: "13000.00" },
    { key: "discretionaryReserve", value: "6500.00" },
    { key: "availableToInvestors", value: "110500.00" },
    { key: "endingRetained", value: "50500.00" },
  ]);
});

/** Every debit equals every credit in each entry. */
const balanced = ({ entries }: ProfitAppropriationExpectation) =>
  entries.every(({ lines }) => {
    const side = (pick: "debit" | "credit") =>
      lines.reduce((sum, line) => sum + cents(line[pick] ?? "0.00"), 0n);
    return side("debit") === side("credit");
  });

it.each(valued)(
  "FA-10's hand figures add up step by step ($inputs.openingRetained)",
  ({ inputs, expected }) => {
    const reserves = cents(expected.statutoryReserve) + cents(expected.discretionaryReserve);
    expect(cents(inputs.openingRetained) + cents(inputs.netProfit)).toBe(
      cents(expected.distributable),
    );
    expect(reserves <= cents(expected.appropriationBase)).toBe(true);
    expect(cents(expected.statutoryReserve) <= cents(expected.statutoryRoom)).toBe(true);
    expect(cents(expected.distributable) - reserves).toBe(cents(expected.availableToInvestors));
    expect(cents(expected.availableToInvestors) - cents(expected.dividends)).toBe(
      cents(expected.endingRetained),
    );
    expect(balanced(expected)).toBe(true);
  },
);

it("FA-10's contrasts cap, refuse the dividend and limit; the references are the three textbooks", () => {
  const { capped, lossForwardDividends, overRates, roundingPerStep } = fa10Contrasts;
  expect(capped.expected).toMatchObject({ statutoryReserve: "5000.00", statutoryCapped: true });
  expect(lossForwardDividends.expected).toEqual({
    status: "invalid",
    issues: [{ field: "dividends", code: "dividends_exceed_distributable" }],
  });
  expect(overRates.expected).toMatchObject({ discretionaryLimited: true, endingRetained: "0.00" });
  expect(roundingPerStep.expected).toMatchObject({ discretionaryLimited: true });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-fa",
    "chuji-shiwu",
    "cpa-kuaiji",
  ]);
});
