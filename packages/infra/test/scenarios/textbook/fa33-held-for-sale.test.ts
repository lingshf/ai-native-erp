// FAMA-64 (D1256): FA-33 is listed as a calculator on the held-for-sale page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/held-for-sale.test.ts); this layer checks the headline ones.
import { fa33Figures, fa33HeldForSale as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-33 is a calculator on the held-for-sale page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-33")).toEqual({
    id: "FA-33",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/held-for-sale",
    host: null,
    steps: [],
    figures: fa33Figures(sample),
  });
  expect(fa33Figures(sample)).toEqual([
    { key: "classificationImpairment", value: "50000.00" },
    { key: "reversal", value: "25000.00" },
  ]);
});

it("an interpret round trip carries the measurement, the reversal and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "heldForSale", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    bookValue: "550000.00",
    classificationNet: "500000.00",
    classificationImpairment: "50000.00",
    carryingAmountAfterClassification: "500000.00",
    closingNet: "525000.00",
    closingImpairment: "0.00",
    reversal: "25000.00",
    unrecognisedIncrease: "0.00",
    closingCarryingAmount: "525000.00",
    impairmentAllowance: "25000.00",
    claims: { classification: "impaired", remeasurement: "reversal" },
  });
});
