// FAMA-35 (D1068) AC 1: FA-17 is listed as a calculator on the fair value investment page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/fair-value-investment.test.ts); this layer checks the headline figures only.
import { fa17FairValueInvestment as sample, fa17Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-17 is a calculator on the fair value investment page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-17")).toEqual({
    id: "FA-17",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/fair-value-investment",
    host: null,
    steps: [],
    figures: fa17Figures(sample),
  });
  expect(fa17Figures(sample)).toEqual([
    { key: "profitOrLoss", value: "70000.00" },
    { key: "retainedEarnings", value: "58000.00" },
    { key: "ociTransferred", value: "13000.00" },
  ]);
});

it("an interpret round trip carries both columns' totals, the difference and the row count", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "fairValueInvestment", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    fairValueRows: 2,
    fvtpl: { profitOrLoss: "70000.00" },
    fvoci: { profitOrLoss: "12000.00", retainedEarnings: "58000.00" },
    profitOrLossDifference: "58000.00",
  });
});
