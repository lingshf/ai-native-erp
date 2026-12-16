// FAMA-67 (D1263): FA-35 is listed as a calculator on the error-correction page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/error-correction.test.ts); this layer checks the headline ones.
import { fa35Figures, fa35ErrorCorrection as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-35 is a calculator on the error-correction page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-35")).toEqual({
    id: "FA-35",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/error-correction",
    host: null,
    steps: [],
    figures: fa35Figures(sample),
  });
  expect(fa35Figures(sample)).toEqual([
    { key: "expenseAdjustment", value: "500000.00" },
    { key: "netProfitReduction", value: "375000.00" },
  ]);
});

it("an interpret round trip carries the five changes and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "errorCorrection", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    expenseAdjustment: "500000.00",
    taxExpenseReduction: "125000.00",
    netProfitReduction: "375000.00",
    surplusReserveReduction: "37500.00",
    retainedEarningsReduction: "337500.00",
    claims: { method: "retrospective_restatement", effect: "profit_overstated" },
  });
});
