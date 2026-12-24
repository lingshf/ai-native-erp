// FAMA-94 (D1352): FA-46 is listed as a calculator on the sales-with-right-of-return page, in FA's
// revenue group right after FA-45, whose figures are the sample's own hand-calculated constants;
// the full calculation and claims of the sample (both tables' 16 distinct values: the refund table's
// 10 and the revenue table's 6, its adjustment when returns end being the refund table's last row),
// of a–h, z, z2, all, x1′, r1–r3, u and w as the task book's 对照用例 table gives them; the
// textbook's own n1–n10 and x1, x1″ and x1‴ raise exactly their issues; and an interpret round trip
// over HTTP shows the server recomputes the sample's whitelist. Every figure is asserted once more
// in the core tests; this layer checks the textbook's constants.
import { calculateSalesWithRightOfReturn as calculate } from "@erp/core/application";
import {
  fa46Contrasts as contrasts,
  fa46FieldErrors,
  fa46Figures,
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn as sample,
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
  refundLiabilityAtSale: "500000.00",
  returnAssetAtSale: "400000.00",
  refundLiabilityChange: "-125000.00",
  returnAssetChange: "-100000.00",
  refundLiability: "375000.00",
  returnAsset: "300000.00",
  refundsPaid: "300000.00",
  returnedGoodsCost: "240000.00",
  refundLiabilityLeft: "75000.00",
  returnAssetLeft: "60000.00",
  revenueAtSale: "2000000.00",
  costAtSale: "1600000.00",
  revenueChange: "125000.00",
  costChange: "100000.00",
  cumulativeRevenue: "2200000.00",
  cumulativeCost: "1760000.00",
};
const sampleClaims = { reestimate: "lower", settlement: "fewer" };

it("FA-46 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-46")).toEqual({
    id: "FA-46",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/sales-with-right-of-return",
    host: null,
    steps: [],
    figures: fa46Figures(sample),
  });
  expect(fa46Figures(sample)).toEqual([
    { key: "refundLiabilityAtSale", value: "500000.00" },
    { key: "revenueAtSale", value: "2000000.00" },
    { key: "refundLiabilityChange", value: "125000.00" },
    { key: "refundLiabilityLeft", value: "75000.00" },
    { key: "cumulativeRevenue", value: "2200000.00" },
  ]);
});

it("the sample's full calculation: the rate revised down, fewer than expected came back", () => {
  const result = calculate(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sampleFigures, claims: sampleClaims });
  expect(sample.expected).toEqual(result);
});

it("the sample's two tables: the refund table's 10 values and the revenue table's 6", () => {
  const result = calculate(sample.inputs);
  if (result.status !== "calculated") throw new Error("the sample is calculated");
  expect([
    [result.refundLiabilityAtSale, result.returnAssetAtSale],
    [result.refundLiabilityChange, result.returnAssetChange],
    [result.refundLiability, result.returnAsset],
    [result.refundsPaid, result.returnedGoodsCost],
    [result.refundLiabilityLeft, result.returnAssetLeft],
  ]).toEqual([
    ["500000.00", "400000.00"],
    ["-125000.00", "-100000.00"],
    ["375000.00", "300000.00"],
    ["300000.00", "240000.00"],
    ["75000.00", "60000.00"],
  ]);
  expect([
    [result.revenueAtSale, result.costAtSale],
    [result.revenueChange, result.costChange],
    [result.refundLiabilityLeft, result.returnAssetLeft],
    [result.cumulativeRevenue, result.cumulativeCost],
  ]).toEqual([
    ["2000000.00", "1600000.00"],
    ["125000.00", "100000.00"],
    ["75000.00", "60000.00"],
    ["2200000.00", "1760000.00"],
  ]);
});

it("the contrasts are exactly the task book's a–h, z, z2, all, x1′, r1–r3, u and w", () => {
  expect(Object.keys(contrasts)).toEqual("a b c d e f g h z z2 all x1′ r1 r2 r3 u w".split(" "));
});

it.each(Object.entries(contrasts))("%s: the full calculation and claims", (_, contrast) => {
  expect(calculate(contrast.inputs)).toEqual(contrast.expected);
});

it("the textbook's n1–n10 and x1, x1″ and x1‴ raise exactly their issues", () => {
  const codesOf = (inputs: Parameters<typeof calculate>[0]) => {
    const result = calculate(inputs);
    if (result.status === "fieldIssues") return result.issues.map((i) => `${i.field} ${i.code}`);
    return result.status === "invalid" ? result.issues.map((i) => i.code) : [];
  };
  for (const { inputs, issues } of [...fa46FieldErrors, ...fa46RuleBreaks])
    expect(codesOf(inputs)).toEqual(issues);
  expect(fa46RuleBreaks.map(({ inputs }) => codesOf(inputs))).toEqual([
    ["returned_exceeds_sold"],
    ["returned_exceeds_sold"],
    ["returned_exceeds_sold"],
  ]);
});

it("an interpret round trip carries the whitelist and the claims, never the status", async () => {
  const { target, adapter } = await startInterpretFixture();
  const answer = await askInterpret(target, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "salesWithRightOfReturn", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(JSON.stringify(result)).toBe(JSON.stringify({ ...sampleFigures, claims: sampleClaims }));
});
