// FAMA-57 (D1213): MA-24 is listed as a calculator on the economic value added page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/economic-value-added.test.ts); this layer checks the headline ones.
import { ma24EconomicValueAdded as sample, ma24Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-24 is a calculator on the economic value added page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-24")).toEqual({
    id: "MA-24",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/economic-value-added",
    host: null,
    steps: [],
    figures: ma24Figures(sample),
  });
  expect(ma24Figures(sample)).toEqual([
    { key: "eva", value: "7550000.00" },
    { key: "nopat", value: "12500000.00" },
    { key: "charge", value: "4950000.00" },
  ]);
});

it("an interpret round trip carries the figures, ROIC and the claims, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "economicValueAdded", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    adjustment: "4500000.00",
    nopat: "12500000.00",
    capital: "90000000.00",
    charge: "4950000.00",
    eva: "7550000.00",
    roic: "13.89",
    claims: { value: "created", profit: "profitable" },
  });
});
