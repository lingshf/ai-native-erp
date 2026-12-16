// FAMA-63 (D1251): FA-32 is listed as a calculator on the foreign-currency statement translation
// page whose figures are the sample's own hand-calculated constants, and an interpret round trip
// over HTTP shows the server recomputes those values. Every figure is asserted once, in the core
// test (core/test/application/fx-statement-translation.test.ts); this layer checks the headline ones.
import {
  fa32Figures,
  fa32FxStatementTranslation as sample,
  textbookSample,
} from "@erp/core/textbook";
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

it("FA-32 is a calculator on the statement translation page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-32")).toEqual({
    id: "FA-32",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/fx-statement-translation",
    host: null,
    steps: [],
    figures: fa32Figures(sample),
  });
  expect(fa32Figures(sample)).toEqual([
    { key: "translationDifference", value: "165000.00" },
    { key: "closingTranslationDifference", value: "317500.00" },
  ]);
});

it("an interpret round trip carries the translated lines, the difference and the claim", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "fxStatementTranslation", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    assets: "14200000.00",
    liabilities: "5680000.00",
    paidInCapital: "6800000.00",
    netProfit: "1057500.00",
    closingRetainedEarnings: "1402500.00",
    closingTranslationDifference: "317500.00",
    translationDifference: "165000.00",
    claims: { differenceSign: "gain" },
  });
});
