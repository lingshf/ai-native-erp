// FAMA-54 (D1183): FA-27 is listed as a calculator on the investment-property page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/investment-property.test.ts); this layer checks the headline ones.
import { fa27InvestmentProperty as sample, fa27Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-27 is a calculator on the investment-property page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-27")).toEqual({
    id: "FA-27",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/investment-property",
    host: null,
    steps: [],
    figures: fa27Figures(sample),
  });
  expect(fa27Figures(sample)).toEqual([
    { key: "costDepreciation", value: "500000.00" },
    { key: "costCarrying", value: "8500000.00" },
    { key: "cumulative", value: "2700000.00" },
  ]);
});

it("an interpret round trip carries the years, the totals, both carrying amounts and the claims, no schedule", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "investmentProperty", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    years: 3,
    totals: {
      costDepreciation: "1500000.00",
      fairValueChange: "1200000.00",
      difference: "2700000.00",
    },
    end: { costCarrying: "8500000.00", fairValue: "11200000.00" },
    claims: { cumulative: "fvHigher", fvLoss: "some", firstLossYear: 2, lossYears: 1 },
  });
});
