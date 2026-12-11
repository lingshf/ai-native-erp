// FAMA-48 (D1141) AC 6: FA-24 is listed as a calculator on the provisions page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/provisions.test.ts); this layer checks the headline figures.
import { fa24Figures, fa24Provisions as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-24 is a calculator on the provisions page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-24")).toEqual({
    id: "FA-24",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/provisions",
    host: null,
    steps: [],
    figures: fa24Figures(sample),
  });
  expect(fa24Figures(sample)).toEqual([
    { key: "bestEstimate", value: "105000.00" },
    { key: "carrying", value: "100000.00" },
    { key: "firstYearInterest", value: "5000.00" },
    { key: "reimbursementAsset", value: "30000.00" },
  ]);
});

it("an interpret round trip carries E 105,000.00, C 100,000.00 and A 30,000.00", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "provisions", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    classification: "recognise",
    basis: "expectedValue",
    bestEstimate: "105000.00",
    carrying: "100000.00",
    firstYearInterest: "5000.00",
    reimbursementAsset: "30000.00",
  });
});
