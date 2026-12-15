// FAMA-61 (D1233): MA-26 is listed as a calculator on the optimal cash balance page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/optimal-cash-balance.test.ts); this layer checks the headline ones.
import { ma26Figures, ma26OptimalCashBalance as sample, textbookSample } from "@erp/core/textbook";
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

it("MA-26 is a calculator on the optimal cash balance page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-26")).toEqual({
    id: "MA-26",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/optimal-cash-balance",
    host: null,
    steps: [],
    figures: ma26Figures(sample),
  });
  expect(ma26Figures(sample)).toEqual([
    { key: "optimum", value: "60000.00" },
    { key: "optimalTotal", value: "3600.00" },
    { key: "currentTotal", value: "4080.00" },
    { key: "delta", value: "480.00" },
  ]);
});

it("an interpret round trip carries the two columns, Δ and the position, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "optimalCashBalance", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { status: _, ...whitelist } = sample.expected;
  expect(result).toEqual(whitelist);
});
