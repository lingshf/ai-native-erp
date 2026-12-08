// FAMA-33 (D1055) AC 1: FA-15 is listed as a calculator on the debt-investment page whose ✦ figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/debt-investment.test.ts); this layer checks the headline figures only.
import { fa15DebtInvestment as sample, fa15Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-15 is a calculator on the debt-investment page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-15")).toEqual({
    id: "FA-15",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/debt-investment",
    host: null,
    steps: [],
    figures: fa15Figures(sample),
  });
  expect(fa15Figures(sample)).toEqual([
    { key: "initialAmount", value: "1000000.00" },
    { key: "effectiveRatePercent", value: "9.9953" },
    { key: "totalInterestIncome", value: "545000.00" },
  ]);
});

it("an interpret round trip carries the sample's figures, row count and three entries", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "debtInvestment", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  expect(context && "result" in context ? context.result : null).toMatchObject({
    status: "ok",
    initialAmount: "1000000.00",
    effectiveRatePercent: "9.9953",
    totalInterestIncome: "545000.00",
    scheduleRows: 5,
    entries: [{ step: "initialRecognition" }, { step: "firstInterest" }, { step: "firstCoupon" }],
  });
});
