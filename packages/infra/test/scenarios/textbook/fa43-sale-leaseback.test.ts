// FAMA-88 (D1336): FA-43 is listed as a calculator on the sale-leaseback page, in FA's lease
// group, whose figures are the sample's own hand-calculated constants; the full calculation of
// the sample (a sale above fair value: extra financing and most of the gain deferred), of contrast
// c (below fair value: prepaid rent added to the right-of-use asset) and of contrast i (not a
// sale: the asset stays and the price is a financial liability); and an interpret round trip over
// HTTP shows the server recomputes those values. Every figure is asserted once, in the core test;
// this layer checks the headline ones.
import { calculateSaleLeaseback } from "@erp/core/application";
import {
  fa43Contrasts as contrasts,
  fa43Figures,
  fa43SaleLeaseback as sample,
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
  annuityFactor: "7.7217",
  presentValue: "3706432.77",
  offMarketAmount: "400000.00",
  marketValue: "3306432.77",
  rightOfUseAsset: "1983859.66",
  totalGain: "2000000.00",
  recognisedGain: "677426.89",
  retainedGain: "1322573.11",
  leaseLiability: "3306432.77",
  extraFinancing: "400000.00",
  entryTotal: "7383859.66",
  claims: { pricing: "aboveFair", gainShare: "mostDeferred" },
};

it("FA-43 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-43")).toEqual({
    id: "FA-43",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/sale-leaseback",
    host: null,
    steps: [],
    figures: fa43Figures(sample),
  });
  expect(fa43Figures(sample)).toEqual([
    { key: "annuityFactor", value: "7.7217" },
    { key: "presentValue", value: "3706432.77" },
    { key: "rightOfUseAsset", value: "1983859.66" },
    { key: "marketValue", value: "3306432.77" },
    { key: "recognisedGain", value: "677426.89" },
    { key: "offMarketAmount", value: "400000.00" },
    { key: "totalGain", value: "2000000.00" },
    { key: "retainedGain", value: "1322573.11" },
  ]);
});

it("the sample's full calculation: extra financing above fair value, most of the gain deferred", () => {
  expect(calculateSaleLeaseback(sample.inputs)).toEqual({
    status: "calculated",
    transfer: "sale",
    ...sampleResult,
  });
});

it("contrast c's full calculation: prepaid rent below fair value, added to the asset", () => {
  expect(calculateSaleLeaseback(contrasts.belowFair.inputs)).toEqual({
    status: "calculated",
    transfer: "sale",
    annuityFactor: "7.7217",
    presentValue: "3706432.77",
    offMarketAmount: "400000.00",
    marketValue: "4106432.77",
    rightOfUseAsset: "2463859.66",
    totalGain: "2000000.00",
    recognisedGain: "357426.89",
    retainedGain: "1642573.11",
    leaseLiability: "3706432.77",
    extraFinancing: "0.00",
    entryTotal: "7063859.66",
    claims: { pricing: "belowFair", gainShare: "mostDeferred" },
  });
});

it("contrast i's full calculation: not a sale, the price received is a financial liability", () => {
  expect(calculateSaleLeaseback(contrasts.notSale.inputs)).toEqual({
    status: "calculated",
    transfer: "notSale",
    financialLiability: "5400000.00",
    entryTotal: "5400000.00",
    claims: { pricing: "notSale", gainShare: "notSale" },
  });
});

it("an interpret round trip carries the figures and the claims, never the status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "saleLeaseback", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sampleResult);
});
