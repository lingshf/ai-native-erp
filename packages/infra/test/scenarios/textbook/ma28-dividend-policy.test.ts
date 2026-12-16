// FAMA-68 (D1265): MA-28 is listed as a calculator on the dividend-policy page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/dividend-policy.test.ts); this layer checks the headline ones.
import { ma28Figures, ma28DividendPolicy as sample, textbookSample } from "@erp/core/textbook";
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

it("MA-28 is a calculator on the dividend-policy page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-28")).toEqual({
    id: "MA-28",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/dividend-policy",
    host: null,
    steps: [],
    figures: ma28Figures(sample),
  });
  expect(ma28Figures(sample)).toEqual([
    { key: "residualDividend", value: "920000.00" },
    { key: "fixedDividend", value: "800000.00" },
  ]);
});

it("an interpret round trip carries both policies and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "dividendPolicy", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    equityNeed: "1080000.00",
    residualDividend: "920000.00",
    residualRetained: "1080000.00",
    externalEquity: "0.00",
    fixedDividend: "800000.00",
    fixedRetained: "1200000.00",
    difference: "120000.00",
    claims: { residual: "pays", comparison: "residual_higher" },
  });
});
