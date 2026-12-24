// FAMA-93 (D1348): MA-43 is listed as a calculator on the safety stock page whose figures are the
// sample's own constants from the exact-fraction script; the sample's two tables are computed in
// full (three options × reorder point, stockout cost, carrying cost and total, then the seven
// summary values) and contrasts a, b, c, t, k0, u0, u0k0, m, r, z, o, x2′ and w each give every
// option, the lowest and the claims; the whole-set rules x1, x1′, x2, x2″ and x1+x2 refuse a set
// with no answer; and an interpret round trip over HTTP shows the server recomputes the whitelist.
// This layer checks them through the application's exports.
import { calculateSafetyStock } from "@erp/core/application";
import {
  ma43Contrasts as contrasts,
  ma43Figures,
  ma43RuleBreaks,
  ma43SafetyStock as sample,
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

it("MA-43 is a calculator on its own page quoting its exact figures", () => {
  expect(textbookSample("MA-43")).toEqual({
    id: "MA-43",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/safety-stock",
    host: null,
    steps: [],
    figures: ma43Figures(sample),
  });
  expect(ma43Figures(sample)).toEqual([
    { key: "meanDemand", value: "100.00" },
    { key: "reorderPoint", value: "110.00" },
    { key: "stockoutCost", value: "24.00" },
    { key: "carryingCost", value: "30.00" },
    { key: "totalCost", value: "54.00" },
    { key: "safetyStock", value: "10.00" },
    { key: "expectedShortage", value: "0.50" },
  ]);
});

it("the sample's two tables in full: three options, then the seven summary values", () => {
  const result = calculateSafetyStock(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sample.expected });
  if (result.status !== "calculated") throw new Error("expected figures");
  const table = result.options.map((option) => [
    option.reorderPoint,
    option.stockoutCost,
    option.carryingCost,
    option.totalCost,
  ]);
  expect(table).toEqual([
    ["100.00", "144.00", "0.00", "144.00"],
    ["110.00", "24.00", "30.00", "54.00"],
    ["120.00", "0.00", "60.00", "60.00"],
  ]);
  expect(result).toMatchObject({
    meanDemand: "100.00",
    lowestIndex: 1,
    tie: false,
    lowest: { safetyStock: "10.00", reorderPoint: "110.00", expectedShortage: "0.50" },
    claims: { safetyStock: "positive", stockout: "remaining" },
  });
});

const named = {
  a: contrasts.certain,
  b: contrasts.costlyStockout,
  c: contrasts.cheapStockout,
  t: contrasts.tie,
  k0: contrasts.freeCarrying,
  u0: contrasts.freeStockout,
  u0k0: contrasts.freeBoth,
  m: contrasts.fractionalMean,
  r: contrasts.roundedTotal,
  z: contrasts.hiddenShortage,
  o: contrasts.lowerBounds,
  "x2′": contrasts.zeroRowsRising,
  w: contrasts.widest,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateSafetyStock(example.inputs)).toEqual({
    status: "calculated",
    ...example.expected,
  });
});

it("x1, x1′, x2, x2″ and x1+x2: a set with no answer breaks a whole-set rule", () => {
  for (const { inputs, issues } of ma43RuleBreaks)
    expect(calculateSafetyStock(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: the mean, every option, the lowest and claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "safetyStock", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { tie: _tie, lowestIndex: _index, ...whitelist } = sample.expected;
  expect(result).toEqual(whitelist);
});
