// FAMA-41 (D1103) AC 1: FA-21 is listed as a calculator on the revenue recognition page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/revenue-recognition.test.ts); this layer checks the headline figures.
import { fa21Figures, fa21RevenueRecognition as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-21 is a calculator on the revenue recognition page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-21")).toEqual({
    id: "FA-21",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/revenue-recognition",
    host: null,
    steps: [],
    figures: fa21Figures(sample),
  });
  expect(fa21Figures(sample)).toEqual([
    { key: "transactionPrice", value: "100000.00" },
    { key: "recognisedTotal", value: "77083.34" },
    { key: "gap", value: "12916.66" },
  ]);
});

it("an interpret round trip carries the allocation, the revenue and the gap's side", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "revenueRecognition", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    discount: "20000.00",
    obligations: [
      { allocated: "66666.67", recognised: "66666.67" },
      { allocated: "8333.33", recognised: "4166.67" },
      { allocated: "25000.00", recognised: "6250.00" },
    ],
    recognisedTotal: "77083.34",
    gap: "12916.66",
    gapSide: "receivedExceeds",
    assumption: "noDueUnpaidConsideration",
  });
});
