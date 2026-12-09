// FAMA-39 (D1090) AC 1: MA-16 is listed as a calculator on the variable costing page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/variable-costing.test.ts); this layer checks the headline figures.
import { ma16Figures, ma16VariableCosting as sample, textbookSample } from "@erp/core/textbook";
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

it("MA-16 is a calculator on the variable costing page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-16")).toEqual({
    id: "MA-16",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/variable-costing",
    host: null,
    steps: [],
    figures: ma16Figures(sample),
  });
  expect(ma16Figures(sample)).toEqual([
    { key: "variableCostingProfit", value: "56000.00" },
    { key: "absorptionCostingProfit", value: "80000.00" },
    { key: "endingFixed", value: "24000.00" },
    { key: "difference", value: "24000.00" },
  ]);
});

it("an interpret round trip carries both profits, the ending fixed overhead and the direction", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "variableCosting", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    variableCosting: { operatingProfit: "56000.00" },
    absorptionCosting: { operatingProfit: "80000.00" },
    endingFixed: "24000.00",
    difference: "24000.00",
    direction: "absorptionHigher",
  });
});
