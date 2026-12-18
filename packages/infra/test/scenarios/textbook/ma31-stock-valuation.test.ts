// FAMA-72 (D1290): MA-31 is listed as a calculator on the stock-valuation page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test; this layer
// checks the headline ones.
import { ma31StockValuation as sample, ma31Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-31 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-31")).toEqual({
    id: "MA-31",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/stock-valuation",
    host: null,
    steps: [],
    figures: ma31Figures(sample),
  });
  expect(ma31Figures(sample)).toEqual([
    { key: "shareValue", value: "42.00" },
    { key: "valueLessPrice", value: "2.00" },
    { key: "nextDividend", value: "2.10" },
  ]);
});

it("an interpret round trip carries the valuation and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "stockValuation", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    nextDividend: "2.10",
    shareValue: "42.00",
    valueLessPrice: "2.00",
    claims: { growth: "constant", decision: "worth" },
  });
});
