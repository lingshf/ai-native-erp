// FAMA-84 (D1326): FA-41 is listed as a calculator on the defined-benefit-plan page whose figures
// are the sample's own hand-calculated constants; the full calculation of the sample (a
// remeasurement loss: an actuarial loss and a return below interest income), of contrast a (a
// gain: the return beats interest income by more than the actuarial loss) and of contrast b (none:
// the two parts cancel); and an interpret round trip over HTTP shows the server recomputes those
// values. Every figure is asserted once, in the core test; this layer checks the headline ones.
import { calculateDefinedBenefitPlan } from "@erp/core/application";
import {
  fa41Contrasts as contrasts,
  fa41DefinedBenefitPlan as sample,
  fa41Figures,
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
  interestCost: "50.00",
  interestIncome: "40.00",
  netInterest: "10.00",
  profitOrLoss: "130.00",
  expectedObligation: "1110.00",
  actuarialLoss: "40.00",
  expectedAssets: "880.00",
  returnExcludingInterest: "-10.00",
  otherComprehensiveIncome: "-50.00",
  openingNetLiability: "200.00",
  closingNetLiability: "280.00",
  claims: { remeasurement: "loss" },
};

it("FA-41 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-41")).toEqual({
    id: "FA-41",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/defined-benefit-plan",
    host: null,
    steps: [],
    figures: fa41Figures(sample),
  });
  expect(fa41Figures(sample)).toEqual([
    { key: "profitOrLoss", value: "130.00" },
    { key: "netInterest", value: "10.00" },
    { key: "actuarialLoss", value: "40.00" },
    { key: "closingNetLiability", value: "280.00" },
  ]);
});

it("the sample's full calculation: an actuarial loss and a return below interest income", () => {
  expect(calculateDefinedBenefitPlan(sample.inputs)).toEqual({
    status: "calculated",
    ...sampleResult,
  });
});

it("contrast a's full calculation: the return beats interest income by more than the loss", () => {
  expect(calculateDefinedBenefitPlan(contrasts.gain.inputs)).toMatchObject({
    status: "calculated",
    profitOrLoss: "130.00",
    actuarialLoss: "40.00",
    returnExcludingInterest: "50.00",
    otherComprehensiveIncome: "10.00",
    closingNetLiability: "220.00",
    claims: { remeasurement: "gain" },
  });
});

it("contrast b's full calculation: the return beats interest income by exactly the loss", () => {
  expect(calculateDefinedBenefitPlan(contrasts.none.inputs)).toMatchObject({
    status: "calculated",
    profitOrLoss: "130.00",
    actuarialLoss: "40.00",
    returnExcludingInterest: "40.00",
    otherComprehensiveIncome: "0.00",
    closingNetLiability: "230.00",
    claims: { remeasurement: "none" },
  });
});

it("an interpret round trip carries the figures and the claim, never the status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "definedBenefitPlan", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sampleResult);
});
