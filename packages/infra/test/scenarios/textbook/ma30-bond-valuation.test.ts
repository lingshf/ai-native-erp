// FAMA-71 (D1285): MA-30 is listed as a calculator on the bond-valuation page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test; this layer checks the
// headline ones.
import { ma30BondValuation as sample, ma30Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-30 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-30")).toEqual({
    id: "MA-30",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/bond-valuation",
    host: null,
    steps: [],
    figures: ma30Figures(sample),
  });
  expect(ma30Figures(sample)).toEqual([
    { key: "bondValue", value: "924.18" },
    { key: "valueLessPrice", value: "4.18" },
    { key: "principalPresentValue", value: "620.92" },
  ]);
});

it("an interpret round trip carries the valuation and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "bondValuation", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    annualInterest: "80.00",
    interestPresentValue: "303.26",
    principalPresentValue: "620.92",
    bondValue: "924.18",
    valueLessPrice: "4.18",
    claims: { pricing: "discount", decision: "worth" },
  });
});
