// FAMA-66 (D1261): FA-34 is listed as a calculator on the subsequent-events page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/subsequent-events.test.ts); this layer checks the headline ones.
import { fa34Figures, fa34SubsequentEvents as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-34 is a calculator on the subsequent-events page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-34")).toEqual({
    id: "FA-34",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/subsequent-events",
    host: null,
    steps: [],
    figures: fa34Figures(sample),
  });
  expect(fa34Figures(sample)).toEqual([
    { key: "lossAdjustment", value: "200000.00" },
    { key: "netProfitReduction", value: "150000.00" },
  ]);
});

it("an interpret round trip carries the five changes and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "subsequentEvents", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    lossAdjustment: "200000.00",
    taxExpenseReduction: "50000.00",
    netProfitReduction: "150000.00",
    surplusReserveReduction: "15000.00",
    retainedEarningsReduction: "135000.00",
    claims: { classification: "adjusting", effect: "loss_increase" },
  });
});
