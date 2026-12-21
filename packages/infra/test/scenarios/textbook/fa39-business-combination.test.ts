// FAMA-79 (D1315): FA-39 is listed as a calculator on the business-combination page whose figures
// are the sample's own hand-calculated constants; the full calculation of the sample (not under
// common control, with goodwill) and of contrast a (under common control) balances its entry;
// and an interpret round trip over HTTP shows the server recomputes those values. Every figure is
// asserted once, in the core test; this layer checks the headline ones.
import {
  type BusinessCombinationFigures,
  calculateBusinessCombination,
} from "@erp/core/application";
import {
  fa39Contrasts as contrasts,
  fa39BusinessCombination as sample,
  fa39Figures,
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
/** Σ debits and Σ credits of the entry, in cents. */
function sides({ entries }: BusinessCombinationFigures) {
  const total = (side: string) =>
    entries
      .filter((line) => line.side === side)
      .reduce((sum, line) => sum + cents(line.amount), 0n);
  return [total("debit"), total("credit")];
}

it("FA-39 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-39")).toEqual({
    id: "FA-39",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/business-combination",
    host: null,
    steps: [],
    figures: fa39Figures(sample),
  });
  expect(fa39Figures(sample)).toEqual([
    { key: "fairShare", value: "8000000.00" },
    { key: "goodwill", value: "1000000.00" },
    { key: "bargainGain", value: "0.00" },
    { key: "nonControllingInterest", value: "2000000.00" },
  ]);
});

it("the sample's full calculation: goodwill, two entry lines, debits equal credits", () => {
  const result = calculateBusinessCombination(sample.inputs);
  if (result.status !== "calculated") throw new Error("expected figures");
  expect(result).toMatchObject({
    controlType: "nonCommon",
    fairShare: "8000000.00",
    goodwill: "1000000.00",
    nonControllingInterest: "2000000.00",
    bookShare: null,
    claims: { controlType: "nonCommon", consideration: "exceeds" },
  });
  expect(result.entries).toHaveLength(2);
  expect(sides(result)).toEqual([cents("9000000.00"), cents("9000000.00")]);
});

it("contrast a's full calculation: under common control, four entry lines that balance", () => {
  const result = calculateBusinessCombination(contrasts.common.inputs);
  if (result.status !== "calculated") throw new Error("expected figures");
  expect(result).toMatchObject({
    controlType: "common",
    fairShare: null,
    goodwill: null,
    bookShare: "6400000.00",
    difference: "2600000.00",
    premiumReduced: "500000.00",
    retainedReduced: "2100000.00",
    claims: { controlType: "common", consideration: "exceeds" },
  });
  expect(result.entries).toHaveLength(4);
  expect(sides(result)).toEqual([cents("9000000.00"), cents("9000000.00")]);
});

it("an interpret round trip carries the figures and the claims, never the entry", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "businessCombination", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    fairShare: "8000000.00",
    goodwill: "1000000.00",
    bargainGain: "0.00",
    nonControllingInterest: "2000000.00",
    bookShare: null,
    difference: null,
    premiumReduced: null,
    retainedReduced: null,
    premiumAdded: null,
    claims: { controlType: "nonCommon", consideration: "exceeds" },
  });
});
