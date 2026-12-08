// FAMA-36 (D1070) AC 1: FA-18 is listed as a calculator on the expected credit loss page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/expected-credit-loss.test.ts); this layer checks the headline figures only.
import { fa18ExpectedCreditLoss as sample, fa18Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-18 is a calculator on the expected credit loss page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-18")).toEqual({
    id: "FA-18",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/expected-credit-loss",
    host: null,
    steps: [],
    figures: fa18Figures(sample),
  });
  expect(fa18Figures(sample)).toEqual([
    { key: "totalInterestIncome", value: "406060.00" },
    { key: "totalImpairment", value: "210009.35" },
    { key: "closingLossAllowance", value: "230000.00" },
  ]);
});

it("an interpret round trip carries the row count, period 4 and the three totals", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "expectedCreditLoss", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    assessmentRows: 4,
    excerpt: [
      { period: 1 },
      { period: 2 },
      { period: 4, interestBasisAmount: "935548.91", allowanceUnwinding: "19990.65" },
    ],
    totalInterestIncome: "406060.00",
    totalImpairment: "210009.35",
    closingLossAllowance: "230000.00",
  });
});
