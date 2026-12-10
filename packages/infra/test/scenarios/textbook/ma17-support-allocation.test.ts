// FAMA-42 (D1120) AC 6: MA-17 is listed as a calculator on the support allocation page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/support-allocation.test.ts); this layer checks the headline figures.
import { ma17Figures, ma17SupportAllocation as sample, textbookSample } from "@erp/core/textbook";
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

it("MA-17 is a calculator on the support allocation page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-17")).toEqual({
    id: "MA-17",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/support-allocation",
    host: null,
    steps: [],
    figures: ma17Figures(sample),
  });
  expect(ma17Figures(sample)).toEqual([
    { key: "directP1", value: "55277.78" },
    { key: "stepDownP1", value: "53111.11" },
    { key: "reciprocalP1", value: "53877.55" },
    { key: "costTotal", value: "100000.00" },
  ]);
});

it("an interpret round trip carries the three methods' totals and the reciprocal total costs", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "supportAllocation", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    direct: ["55277.78", "44722.22"],
    stepDown: { pools: ["60000.00", "52000.00"], totals: ["53111.11", "46888.89"] },
    reciprocal: { totalCosts: ["65306.12", "53061.22"], totals: ["53877.55", "46122.45"] },
    costTotal: "100000.00",
  });
});
