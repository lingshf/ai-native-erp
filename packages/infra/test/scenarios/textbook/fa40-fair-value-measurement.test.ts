// FAMA-82 (D1321): FA-40 is listed as a calculator on the fair-value-measurement page whose
// figures are the sample's own hand-calculated constants; the full calculation of the sample (no
// principal market: B is the most advantageous, its fair value below A's), of contrast a (A the
// principal market although B nets more) and of contrast c (A nets more and is used); and an
// interpret round trip over HTTP shows the server recomputes those values. Every figure is
// asserted once, in the core test; this layer checks the headline ones.
import { calculateFairValueMeasurement } from "@erp/core/application";
import {
  fa40Contrasts as contrasts,
  fa40FairValueMeasurement as sample,
  fa40Figures,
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

it("FA-40 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-40")).toEqual({
    id: "FA-40",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/fair-value-measurement",
    host: null,
    steps: [],
    figures: fa40Figures(sample),
  });
  expect(fa40Figures(sample)).toEqual([
    { key: "netB", value: "22.00" },
    { key: "netA", value: "21.00" },
    { key: "fairValue", value: "23.00" },
    { key: "priceLessTransportA", value: "24.00" },
  ]);
});

it("the sample's full calculation: market B is the most advantageous, its fair value below A's", () => {
  expect(calculateFairValueMeasurement(sample.inputs)).toEqual({
    status: "calculated",
    netA: "21.00",
    netB: "22.00",
    priceLessTransportA: "24.00",
    priceLessTransportB: "23.00",
    fairValue: "23.00",
    market: "B",
    claims: { basis: "mostAdvantageousNotHighest" },
  });
});

it("contrast a's full calculation: market A is principal although market B nets more", () => {
  expect(calculateFairValueMeasurement(contrasts.principalA.inputs)).toMatchObject({
    status: "calculated",
    netA: "21.00",
    netB: "22.00",
    fairValue: "24.00",
    market: "A",
    claims: { basis: "principalOverAdvantageous" },
  });
});

it("contrast c's full calculation: market A nets more and is the most advantageous", () => {
  expect(calculateFairValueMeasurement(contrasts.cheaperA.inputs)).toMatchObject({
    status: "calculated",
    netA: "23.00",
    netB: "22.00",
    fairValue: "24.00",
    market: "A",
    claims: { basis: "mostAdvantageous" },
  });
});

it("an interpret round trip carries the figures and the claim, never the status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "fairValueMeasurement", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    netA: "21.00",
    netB: "22.00",
    priceLessTransportA: "24.00",
    priceLessTransportB: "23.00",
    fairValue: "23.00",
    market: "B",
    claims: { basis: "mostAdvantageousNotHighest" },
  });
});
