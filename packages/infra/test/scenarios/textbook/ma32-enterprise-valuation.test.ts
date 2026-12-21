// FAMA-73 (D1299): MA-32 is listed as a calculator on the enterprise-valuation page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test; this layer
// checks the headline ones.
import {
  ma32EnterpriseValuation as sample,
  ma32Figures,
  textbookSample,
} from "@erp/core/textbook";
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

it("MA-32 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-32")).toEqual({
    id: "MA-32",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/enterprise-valuation",
    host: null,
    steps: [],
    figures: ma32Figures(sample),
  });
  expect(ma32Figures(sample)).toEqual([
    { key: "terminalPresentValue", value: "12622.09" },
    { key: "forecastPresentValue", value: "1725.01" },
    { key: "entityValue", value: "14347.10" },
    { key: "equityValue", value: "11347.10" },
    { key: "presentValue1", value: "545.45" },
    { key: "presentValue2", value: "578.51" },
    { key: "presentValue3", value: "601.05" },
    { key: "terminalValue", value: "16800.00" },
  ]);
});

it("an interpret round trip carries the valuation and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "enterpriseValuation", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    presentValue1: "545.45",
    presentValue2: "578.51",
    presentValue3: "601.05",
    forecastPresentValue: "1725.01",
    terminalValue: "16800.00",
    terminalPresentValue: "12622.09",
    entityValue: "14347.10",
    equityValue: "11347.10",
    claims: { terminal: "dominant", equity: "positive" },
  });
});
