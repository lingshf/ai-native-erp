// FAMA-62 (D1240): FA-31 is listed as a calculator on the non-monetary asset exchange page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/nonmonetary-exchange.test.ts); this layer checks the headline ones.
import { fa31Figures, fa31NonmonetaryExchange as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-31 is a calculator on the non-monetary exchange page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-31")).toEqual({
    id: "FA-31",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/nonmonetary-exchange",
    host: null,
    steps: [],
    figures: fa31Figures(sample),
  });
  expect(fa31Figures(sample)).toEqual([
    { key: "cost", value: "810000.00" },
    { key: "gain", value: "150000.00" },
    { key: "alternativeCost", value: "660000.00" },
  ]);
});

it("an interpret round trip carries the basis, ratio, cost, gain, comparison and claims, no entry", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "nonmonetaryExchange", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    basis: "fairValue",
    bootRatio: "6.25%",
    cost: "810000.00",
    gain: "150000.00",
    alternative: { cost: "660000.00", gain: "0.00" },
    claims: { basis: "fairValue", gainLoss: "gain" },
  });
});
