// FAMA-51 (D1166): MA-21 is listed as a calculator on the high-low page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/high-low.test.ts); this layer checks the headline ones.
import { ma21HighLow as sample, ma21Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-21 is a calculator on the high-low page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-21")).toEqual({
    id: "MA-21",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/high-low",
    host: null,
    steps: [],
    figures: ma21Figures(sample),
  });
  expect(ma21Figures(sample)).toEqual([
    { key: "variableRate", value: "2.1000" },
    { key: "fixedCost", value: "6300.00" },
    { key: "forecastCost", value: "19950.00" },
  ]);
});

it("an interpret round trip carries the two points, b, a, y0 and the claims, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "highLow", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    high: { row: 4, activity: "7000", cost: "21000.00" },
    low: { row: 3, activity: "3000", cost: "12600.00" },
    variableRate: "2.1000",
    fixedCost: "6300.00",
    forecastCost: "19950.00",
    claims: {
      variable: "positive",
      fixed: "positive",
      extremes: "same",
      prediction: "withinRange",
    },
  });
});
