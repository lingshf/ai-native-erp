// FAMA-50 (D1149) AC 8: FA-25 is listed as a calculator on the borrowing costs page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/borrowing-costs.test.ts); this layer checks the headline ones.
import { fa25BorrowingCosts as sample, fa25Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-25 is a calculator on the borrowing costs page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-25")).toEqual({
    id: "FA-25",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/borrowing-costs",
    host: null,
    steps: [],
    figures: fa25Figures(sample),
  });
  expect(fa25Figures(sample)).toEqual([
    { key: "specificCapitalised", value: "76250.00" },
    { key: "generalCapitalised", value: "48166.67" },
    { key: "totalCapitalised", value: "124416.67" },
    { key: "totalExpensed", value: "331833.33" },
  ]);
});

it("an interpret round trip carries the eight months, the idle income and the two totals", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "borrowingCosts", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    capitalisedMonths: 8,
    claims: {
      suspension: "suspended",
      period: "some",
      specific: "present",
      idle: "positive",
      specificAllocation: "partly",
      general: "belowCap",
    },
    specificInterest: "120000.00",
    specificCapitalised: "76250.00",
    specificExpensed: "40000.00",
    idleIncome: "3750.00",
    generalInterest: "340000.00",
    capitalisationRate: "6.8000",
    weightedExcess: "708333.33",
    generalCapitalised: "48166.67",
    generalExpensed: "291833.33",
    totalCapitalised: "124416.67",
    totalExpensed: "331833.33",
  });
});
