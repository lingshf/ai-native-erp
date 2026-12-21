// FAMA-75 (D1309): FA-38 is listed as a calculator on the lessor-lease page whose figures are the
// sample's own hand-calculated constants; the full calculation of the sample (a finance lease)
// and of contrast c (an operating lease) holds Σ interest = UF and closes at U; and an interpret
// round trip over HTTP shows the server recomputes those values. Every figure is asserted once,
// in the core test; this layer checks the headline ones.
import { calculateLessorLease } from "@erp/core/application";
import {
  fa38Contrasts as contrasts,
  fa38LessorLease as sample,
  fa38Figures,
  fa38Rows,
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

const cents = (text: string) => BigInt(text.replace(".", ""));

it("FA-38 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-38")).toEqual({
    id: "FA-38",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/lessor-lease",
    host: null,
    steps: [],
    figures: fa38Figures(sample),
  });
  expect(fa38Figures(sample)).toEqual([
    { key: "receiptsPresentValue", value: "421236.38" },
    { key: "fairValue", value: "436181.54" },
    { key: "grossInvestment", value: "520000.00" },
    { key: "netInvestment", value: "436181.54" },
    { key: "unearnedFinanceIncome", value: "83818.46" },
  ]);
});

it("the sample's full calculation: a finance lease, Σ interest = UF, the last row closes at U", () => {
  const result = calculateLessorLease(sample.inputs);
  if (result.status !== "calculated") throw new Error("expected figures");
  expect(result).toMatchObject({
    classification: "finance",
    grossInvestment: "520000.00",
    netInvestment: "436181.54",
    unearnedFinanceIncome: "83818.46",
    firstPeriodInterest: "26170.89",
    claims: { term: "met", presentValue: "met" },
  });
  expect(result.schedule).toEqual(fa38Rows);
  const interest = result.schedule.reduce((total, row) => total + cents(row.interest), 0n);
  expect(interest).toBe(cents("83818.46"));
  expect(result.schedule.at(-1)?.closing).toBe("20000.00");
});

it("contrast c's full calculation: an operating lease, rent over the term, no schedule", () => {
  expect(calculateLessorLease(contrasts.operating.inputs)).toEqual({
    status: "calculated",
    receiptsPresentValue: "421236.38",
    fairValue: "570688.01",
    classification: "operating",
    grossInvestment: null,
    netInvestment: null,
    unearnedFinanceIncome: null,
    firstPeriodInterest: null,
    totalRentalIncome: "500000.00",
    schedule: [],
    claims: { term: "notMet", presentValue: "notMet" },
  });
});

it("an interpret round trip carries the classification and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "lessorLease", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    receiptsPresentValue: "421236.38",
    fairValue: "436181.54",
    classification: "finance",
    grossInvestment: "520000.00",
    netInvestment: "436181.54",
    unearnedFinanceIncome: "83818.46",
    firstPeriodInterest: "26170.89",
    totalRentalIncome: "500000.00",
    claims: { term: "met", presentValue: "met" },
  });
});
