// FAMA-86 (D1331): FA-42 is listed as a calculator on the equity-method-transition page whose
// figures are the sample's own hand-calculated constants; the full calculation of the sample
// (goodwill and a disposal gain), of contrast b (a bargain: the remaining cost below its share of
// the acquisition-date fair net assets, topped up through retained earnings) and of contrast d (a
// disposal loss); and an interpret round trip over HTTP shows the server recomputes those values.
// Every figure is asserted once, in the core test; this layer checks the headline ones.
import { calculateEquityMethodTransition } from "@erp/core/application";
import {
  fa42Contrasts as contrasts,
  fa42Figures,
  fa42EquityMethodTransition as sample,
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

/** The sample's figures by hand, in the result's order: what the page shows and the model sees. */
const sampleResult = {
  remainingPercent: "40.00",
  disposedCarryingAmount: "2000000.00",
  disposalGain: "600000.00",
  remainingCost: "4000000.00",
  retainedFairShare: "3600000.00",
  costLessShare: "400000.00",
  costAdjustment: "0.00",
  priorShare: "480000.00",
  currentShare: "200000.00",
  ociShare: "80000.00",
  adjustedCarryingAmount: "4760000.00",
  retainedEarningsAdjustment: "480000.00",
  surplusReserve: "48000.00",
  undistributedProfit: "432000.00",
  investmentIncome: "800000.00",
  claims: { initialDifference: "goodwill", disposal: "gain" },
};

it("FA-42 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-42")).toEqual({
    id: "FA-42",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/equity-method-transition",
    host: null,
    steps: [],
    figures: fa42Figures(sample),
  });
  expect(fa42Figures(sample)).toEqual([
    { key: "priorShare", value: "480000.00" },
    { key: "currentShare", value: "200000.00" },
    { key: "ociShare", value: "80000.00" },
    { key: "adjustedCarryingAmount", value: "4760000.00" },
    { key: "costLessShare", value: "400000.00" },
    { key: "disposalGain", value: "600000.00" },
    { key: "investmentIncome", value: "800000.00" },
  ]);
});

it("the sample's full calculation: goodwill with no adjustment and a disposal gain", () => {
  expect(calculateEquityMethodTransition(sample.inputs)).toEqual({
    status: "calculated",
    ...sampleResult,
  });
});

it("contrast b's full calculation: a bargain added to cost and retained earnings", () => {
  expect(calculateEquityMethodTransition(contrasts.bargain.inputs)).toMatchObject({
    status: "calculated",
    retainedFairShare: "4400000.00",
    costLessShare: "-400000.00",
    costAdjustment: "400000.00",
    adjustedCarryingAmount: "5160000.00",
    retainedEarningsAdjustment: "880000.00",
    surplusReserve: "88000.00",
    undistributedProfit: "792000.00",
    investmentIncome: "800000.00",
    claims: { initialDifference: "bargain", disposal: "gain" },
  });
});

it("contrast d's full calculation: proceeds below the carrying amount sold, a loss", () => {
  expect(calculateEquityMethodTransition(contrasts.disposalLoss.inputs)).toMatchObject({
    status: "calculated",
    disposedCarryingAmount: "2000000.00",
    disposalGain: "-200000.00",
    costLessShare: "400000.00",
    adjustedCarryingAmount: "4760000.00",
    investmentIncome: "0.00",
    claims: { initialDifference: "goodwill", disposal: "loss" },
  });
});

it("an interpret round trip carries the figures and the claims, never the status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "equityMethodTransition", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sampleResult);
});
