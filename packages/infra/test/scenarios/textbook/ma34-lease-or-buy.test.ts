// FAMA-77 (D1311): MA-34 is listed as a calculator on the lease-or-buy page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure and contrast is asserted once, in the core test; this
// layer checks the headline ones.
import { ma34LeaseOrBuy as sample, ma34Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-34 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-34")).toEqual({
    id: "MA-34",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/lease-or-buy",
    host: null,
    steps: [],
    figures: ma34Figures(sample),
  });
  expect(ma34Figures(sample)).toEqual([
    { key: "netAdvantageOfLeasing", value: "53382.00" },
    { key: "pvAfterTaxRent", value: "848234.25" },
    { key: "netCostOfBuying", value: "901616.25" },
    { key: "afterTaxResidual", value: "225000.00" },
    { key: "annuityFactor", value: "4.9173" },
    { key: "pvTaxShields", value: "184398.75" },
    { key: "pvResidual", value: "113985.00" },
  ]);
});

it("an interpret round trip carries the fifteen figures and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "leaseOrBuy", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    afterTaxBorrowingRate: "6.00",
    annuityFactor: "4.9173",
    discountFactor: "0.5066",
    annualDepreciation: "150000.00",
    depreciationTaxShield: "37500.00",
    pvTaxShields: "184398.75",
    bookValueAtEnd: "300000.00",
    disposalGain: "-100000.00",
    gainTax: "-25000.00",
    afterTaxResidual: "225000.00",
    pvResidual: "113985.00",
    netCostOfBuying: "901616.25",
    afterTaxRent: "172500.00",
    pvAfterTaxRent: "848234.25",
    netAdvantageOfLeasing: "53382.00",
    claims: { decision: "leaseBetter", residualTax: "noGainTax" },
  });
});
