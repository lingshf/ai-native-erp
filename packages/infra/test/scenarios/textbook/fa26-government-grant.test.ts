// FAMA-52 (D1173): FA-26 is listed as a calculator on the government-grants page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/government-grant.test.ts); this layer checks the headline ones.
import { fa26GovernmentGrant as sample, fa26Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-26 is a calculator on the government-grants page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-26")).toEqual({
    id: "FA-26",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/government-grants",
    host: null,
    steps: [],
    figures: fa26Figures(sample),
  });
  expect(fa26Figures(sample)).toEqual([
    { key: "grossDepreciation", value: "120000.00" },
    { key: "release", value: "60000.00" },
    { key: "netDepreciation", value: "60000.00" },
  ]);
});

it("an interpret round trip carries year 1, the totals, the years and the claims, no schedule", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "governmentGrant", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const columns = (gross: string, release: string, net: string) => ({
    grossDepreciation: gross,
    release,
    grossNet: net,
    netDepreciation: net,
  });
  expect(result).toEqual({
    firstYear: columns("120000.00", "60000.00", "60000.00"),
    totals: columns("1200000.00", "600000.00", "600000.00"),
    years: 10,
    claims: {
      effect: "sameEveryYear",
      coverage: "partial",
      firstDifferentYear: null,
      differentYears: 0,
      grossNegative: "none",
      firstNegativeYear: null,
      negativeYears: 0,
    },
  });
});
