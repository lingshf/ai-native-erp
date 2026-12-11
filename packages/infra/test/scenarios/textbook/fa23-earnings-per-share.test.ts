// FAMA-46 (D1135) AC 6: FA-23 is listed as a calculator on the earnings per share page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/earnings-per-share.test.ts); this layer checks the headline figures.
import { fa23EarningsPerShare as sample, fa23Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-23 is a calculator on the earnings per share page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-23")).toEqual({
    id: "FA-23",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/earnings-per-share",
    host: null,
    steps: [],
    figures: fa23Figures(sample),
  });
  expect(fa23Figures(sample)).toEqual([
    { key: "weightedShares", value: "11500000.00" },
    { key: "basicEps", value: "1.00" },
    { key: "dilutedEps", value: "0.88" },
  ]);
});

it("an interpret round trip carries basic EPS 1.00 and diluted EPS 0.88", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "earningsPerShare", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    available: "11500000.00",
    weightedShares: "11500000.00",
    basic: "1.00",
    diluted: "0.88",
    loss: false,
  });
});
