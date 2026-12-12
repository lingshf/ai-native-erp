// FAMA-53 (D1174): MA-22 is listed as a calculator on the sales-mix page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/sales-mix.test.ts); this layer checks the headline ones.
import { ma22SalesMix as sample, ma22Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-22 is a calculator on the sales-mix page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-22")).toEqual({
    id: "MA-22",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/sales-mix",
    host: null,
    steps: [],
    figures: ma22Figures(sample),
  });
  expect(ma22Figures(sample)).toEqual([
    { key: "compositeMargin", value: "245.00" },
    { key: "breakEvenRevenue", value: "414000.00" },
    { key: "targetRevenue", value: "552000.00" },
  ]);
});

it("an interpret round trip carries W, S, break-even, the target and the claims, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "salesMix", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    margins: ["40.00", "30.00", "15.00"],
    compositeMargin: "245.00",
    compositePrice: "690.00",
    ratio: "35.51",
    breakEven: {
      composite: "600.00",
      units: ["1200.00", "1800.00", "3000.00"],
      revenue: "414000.00",
    },
    target: { composite: "800.00", units: ["1600.00", "2400.00", "4000.00"], revenue: "552000.00" },
    claims: {
      breakEven: "positive",
      margins: "allPositive",
      ratio: "shown",
      target: "entered",
      zeroMarginProducts: [],
      negativeMarginProducts: [],
    },
  });
});
