// FAMA-38 (D1086) AC 1: FA-20 is listed as a calculator on the depreciation page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/fixed-asset-depreciation.test.ts); this layer checks the headline figures.
import {
  fa20FixedAssetDepreciation as sample,
  fa20Figures,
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

it("FA-20 is a calculator on the depreciation page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-20")).toEqual({
    id: "FA-20",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/fixed-asset-depreciation",
    host: null,
    steps: [],
    figures: fa20Figures(sample),
  });
  expect(fa20Figures(sample)).toEqual([
    { key: "depreciableAmount", value: "96000.00" },
    { key: "straightLineFirstYear", value: "19200.00" },
    { key: "doubleDecliningFirstYear", value: "40000.00" },
    { key: "sumOfYearsFirstYear", value: "32000.00" },
  ]);
});

it("an interpret round trip carries D, each method's first year and the switch year", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "fixedAssetDepreciation", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    depreciableAmount: "96000.00",
    firstYear: { straightLine: "19200.00", doubleDeclining: "40000.00", sumOfYears: "32000.00" },
    switchYear: 4,
  });
});
