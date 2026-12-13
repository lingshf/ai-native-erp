// FAMA-56 (D1195): MA-23 is listed as a calculator on the cost of capital page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/cost-of-capital.test.ts); this layer checks the headline ones.
import { ma23CostOfCapital as sample, ma23Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-23 is a calculator on the cost of capital page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-23")).toEqual({
    id: "MA-23",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/cost-of-capital",
    host: null,
    steps: [],
    figures: ma23Figures(sample),
  });
  expect(ma23Figures(sample)).toEqual([
    { key: "waccCapm", value: "7.92" },
    { key: "waccDdm", value: "8.40" },
    { key: "afterTaxDebt", value: "4.50" },
  ]);
});

it("an interpret round trip carries the estimates, the WACCs and the claims, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "costOfCapital", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    afterTaxDebt: "4.50",
    equityCapm: "10.20",
    equityDdm: "11.00",
    debtWeight: "40.00",
    waccCapm: "7.92",
    waccDdm: "8.40",
    taxShield: "0.60",
    claims: { debt: "cheaper", equityGap: "ddmHigher" },
  });
});
