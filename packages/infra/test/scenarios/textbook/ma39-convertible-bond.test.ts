// FAMA-85 (D1327): MA-39 is listed as a calculator on the convertible-bond page whose figures are
// the sample's own hand-calculated constants; contrasts b and c each change a claim; the
// whole-set rules r1–r5 and r3′ refuse a set with no answer; and an interpret round trip over HTTP
// shows the server recomputes those values. Every figure is asserted once, in the core test; this
// layer checks the headline ones.
import { calculateConvertibleBondFinancing } from "@erp/core/application";
import {
  ma39Contrasts as contrasts,
  ma39ConvertibleBond as sample,
  ma39Figures,
  ma39RuleBreaks,
  textbookSample,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../../src/demo-ai.ts";
import { aiHttpFixture } from "../../support/ai-http.ts";
import { recordingPort } from "../../support/ai-intent.ts";
import { askInterpret } from "../../support/ai-interpret.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

it("MA-39 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-39")).toEqual({
    id: "MA-39",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/convertible-bond",
    host: null,
    steps: [],
    figures: ma39Figures(sample),
  });
  expect(ma39Figures(sample)).toEqual([
    { key: "coupon", value: "100.00" },
    { key: "floorValueAtCall", value: "1402.59" },
    { key: "preTaxCost", value: "13.14" },
    { key: "preTaxEquityCost", value: "20.00" },
  ]);
});

it("the sample's full calculation and year table, and b and c changing a claim", () => {
  const result = calculateConvertibleBondFinancing(sample.inputs);
  expect(result).toMatchObject(sample.expected);
  const years = result.status === "calculated" ? result.years : [];
  expect(
    years.map((row) => [row.year, row.straightValue, row.conversionValue, row.floorValue]),
  ).toEqual(sample.years);
  expect(calculateConvertibleBondFinancing(contrasts.redeemed.inputs)).toMatchObject({
    conversionValueAtCall: "1031.06",
    investorReceives: "1050.00",
    preTaxCost: "10.43",
    claims: { conversion: "redeem", range: "tooLow" },
  });
  expect(calculateConvertibleBondFinancing(contrasts.doubleRatio.inputs)).toMatchObject({
    conversionValueAtCall: "2805.17",
    preTaxCost: "20.67",
    claims: { conversion: "convert", range: "tooHigh" },
  });
});

it("r1–r5 and r3′: a set with no answer breaks a whole-set rule", () => {
  for (const { inputs, issues } of ma39RuleBreaks)
    expect(calculateConvertibleBondFinancing(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the seven call-year figures and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "convertibleBond", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    coupon: "100.00",
    straightValueAtCall: "966.20",
    conversionValueAtCall: "1402.59",
    floorValueAtCall: "1402.59",
    investorReceives: "1402.59",
    preTaxCost: "13.14",
    preTaxEquityCost: "20.00",
    claims: { conversion: "convert", range: "within" },
  });
});
