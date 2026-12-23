// FAMA-92 (D1347): FA-45 is listed as a calculator on the customer-loyalty-points page, in FA's
// revenue group, whose figures are the sample's own hand-calculated constants; the full
// calculation and claims of the sample (both tables' 15 values: the allocation table's 9 and the
// points revenue table's 6), of t, a–h, q, x1′, x3′, r1, r2, u and w as the task book's 对照用例
// table gives them; the textbook's own n1–n10 and x1, x2, x3, x3″, q′, x1+x2, x2+x3 raise exactly
// their issues; and an interpret round trip over HTTP shows the server recomputes the sample's
// whitelist. Every figure is asserted once more in the core tests; this layer checks the
// textbook's constants.
import { calculateCustomerLoyaltyPoints as calculate } from "@erp/core/application";
import {
  fa45Contrasts as contrasts,
  fa45FieldErrors,
  fa45Figures,
  fa45RuleBreaks,
  fa45CustomerLoyaltyPoints as sample,
  textbookSample,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../../support/ai-interpret.ts";
import {
  startInterpretFixture,
  stopInterpretFixture,
} from "../../support/interpret-http-fixture.ts";

afterEach(stopInterpretFixture);

/** The sample's calculated figures by hand, in the result's order. */
const sampleFigures = {
  pointsStandalonePrice: "9500.00",
  standaloneTotal: "109500.00",
  goodsAllocated: "91324.20",
  pointsAllocated: "8675.80",
  ratios: { goods: "91.32", points: "8.68" },
  cumulativeRevenue: "4109.59",
  currentRevenue: "4109.59",
  contractLiability: "4566.21",
};
const sampleClaims = { allocation: "discounted", redemption: "partial" };

it("FA-45 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-45")).toEqual({
    id: "FA-45",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/customer-loyalty-points",
    host: null,
    steps: [],
    figures: fa45Figures(sample),
  });
  expect(fa45Figures(sample)).toEqual([
    { key: "pointsStandalonePrice", value: "9500.00" },
    { key: "standaloneTotal", value: "109500.00" },
    { key: "goodsAllocated", value: "91324.20" },
    { key: "pointsAllocated", value: "8675.80" },
    { key: "cumulativeRevenue", value: "4109.59" },
    { key: "currentRevenue", value: "4109.59" },
    { key: "contractLiability", value: "4566.21" },
  ]);
});

it("the sample's full calculation: a discount shared in proportion, 4,500 of 9,500 redeemed", () => {
  const result = calculate(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sampleFigures, claims: sampleClaims });
  expect(sample.expected).toEqual(result);
});

it("the sample's two tables: the allocation table's 9 values and the revenue table's 6", () => {
  const result = calculate(sample.inputs);
  if (result.status !== "calculated") throw new Error("the sample is calculated");
  const { goodsStandalonePrice, contractPrice, priorPointsRevenue } = sample.inputs;
  const { pointsStandalonePrice, standaloneTotal, ratios, goodsAllocated, pointsAllocated } =
    result;
  expect([
    [goodsStandalonePrice, ratios.goods, goodsAllocated],
    [pointsStandalonePrice, ratios.points, pointsAllocated],
    [standaloneTotal, "100.00", contractPrice],
  ]).toEqual([
    ["100000.00", "91.32", "91324.20"],
    ["9500.00", "8.68", "8675.80"],
    ["109500.00", "100.00", "100000.00"],
  ]);
  const { cumulativeRevenue, currentRevenue, contractLiability } = result;
  expect([
    cumulativeRevenue,
    priorPointsRevenue,
    currentRevenue,
    pointsAllocated,
    cumulativeRevenue,
    contractLiability,
  ]).toEqual(["4109.59", "0.00", "4109.59", "8675.80", "4109.59", "4566.21"]);
});

it("the contrasts are exactly the task book's t, a–h, q, x1′, x3′, r1, r2, u and w", () => {
  expect(Object.keys(contrasts)).toEqual("t a b c d e f g h q x1′ x3′ r1 r2 u w".split(" "));
});

it.each(Object.entries(contrasts))("%s: the full calculation and claims", (_, contrast) => {
  expect(calculate(contrast.inputs)).toEqual(contrast.expected);
});

it("the textbook's n1–n10 and x1, x2, x3, x3″, q′, x1+x2, x2+x3 raise exactly their issues", () => {
  const codesOf = (inputs: Parameters<typeof calculate>[0]) => {
    const result = calculate(inputs);
    if (result.status === "fieldIssues") return result.issues.map((i) => `${i.field} ${i.code}`);
    return result.status === "invalid" ? result.issues.map((i) => i.code) : [];
  };
  for (const { inputs, issues } of fa45FieldErrors) expect(codesOf(inputs)).toEqual(issues);
  expect(fa45RuleBreaks.map(({ inputs }) => codesOf(inputs))).toEqual([
    ["expected_exceeds_granted"],
    ["redeemed_exceeds_expected"],
    ["prior_exceeds_cumulative"],
    ["prior_exceeds_cumulative"],
    ["prior_exceeds_cumulative"],
    ["expected_exceeds_granted"],
    ["redeemed_exceeds_expected"],
  ]);
});

it("an interpret round trip carries the whitelist and the claims, never the status", async () => {
  const { target, adapter } = await startInterpretFixture();
  const answer = await askInterpret(target, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "customerLoyaltyPoints", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { ratios, ...amounts } = sampleFigures;
  expect(JSON.stringify(result)).toBe(JSON.stringify({ ...amounts, ratios, claims: sampleClaims }));
});
