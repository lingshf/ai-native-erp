// FAMA-34 (D1059) AC 1: FA-16 is listed as a calculator on the FVOCI debt page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/fvoci-debt.test.ts); this layer checks the headline figures only.
import { fa16FvociDebt as sample, fa16Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-16 is a calculator on the FVOCI debt page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-16")).toEqual({
    id: "FA-16",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/fvoci-debt",
    host: null,
    steps: [],
    figures: fa16Figures(sample),
  });
  expect(fa16Figures(sample)).toEqual([
    { key: "totalInterestIncome", value: "312548.91" },
    { key: "ociReclassified", value: "14451.09" },
    { key: "totalGain", value: "14451.09" },
  ]);
});

it("an interpret round trip carries the sample's figures, row count and seven entries", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "fvociDebt", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    status: "ok",
    totalInterestIncome: "312548.91",
    scheduleRows: 3,
    disposal: { ociReclassified: "14451.09", totalGain: "14451.09" },
  });
  const entries = result && "entries" in result ? result.entries : [];
  expect(entries.map(({ step }) => step)).toEqual([
    "initialRecognition",
    "firstInterest",
    "firstCoupon",
    "firstFairValueChange",
    "disposalFairValueChange",
    "disposal",
    "ociReclassification",
  ]);
});
