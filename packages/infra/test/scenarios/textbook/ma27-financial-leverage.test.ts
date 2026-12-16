// FAMA-65 (D1258): MA-27 is listed as a calculator on the financial leverage page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/financial-leverage.test.ts); this layer checks the headline ones.
import { ma27Figures, ma27FinancialLeverage as sample, textbookSample } from "@erp/core/textbook";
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

it("MA-27 is a calculator on the financial leverage page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-27")).toEqual({
    id: "MA-27",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/financial-leverage",
    host: null,
    steps: [],
    figures: ma27Figures(sample),
  });
  expect(ma27Figures(sample)).toEqual([
    { key: "indifferenceEbit", value: "1500000.00" },
    { key: "equityEps", value: "0.8125" },
    { key: "debtEps", value: "0.8250" },
  ]);
});

it("an interpret round trip carries both plans, the indifference point and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "financialLeverage", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { status: _, ...whitelist } = sample.expected;
  expect(result).toEqual(whitelist);
  expect(result).toMatchObject({
    indifferenceEbit: "1500000.00",
    claims: { choice: "debt", leverageDefined: "both", shownTie: "none" },
  });
});
