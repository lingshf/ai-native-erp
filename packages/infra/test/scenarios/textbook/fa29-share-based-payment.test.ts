// FAMA-58 (D1217): FA-29 is listed as a calculator on the share-based payment page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/share-based-payment.test.ts); this layer checks the headline ones.
import { fa29Figures, fa29ShareBasedPayment as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-29 is a calculator on the share-based payment page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-29")).toEqual({
    id: "FA-29",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/share-based-payment",
    host: null,
    steps: [],
    figures: fa29Figures(sample),
  });
  expect(fa29Figures(sample)).toEqual([
    { key: "lastExpense", value: "97600.00" },
    { key: "totalExpense", value: "302400.00" },
    { key: "premium", value: "378000.00" },
  ]);
});

it("an interpret round trip carries the years, the exercise and the claims, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "shareBasedPayment", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    years: [
      { year: 1, vesting: 125, cumulative: "100000.00", expense: "100000.00" },
      { year: 2, vesting: 128, cumulative: "204800.00", expense: "104800.00" },
      { year: 3, vesting: 126, cumulative: "302400.00", expense: "97600.00" },
    ],
    vested: 126,
    totalExpense: "302400.00",
    exercise: {
      shares: "25200",
      cash: "100800.00",
      transfer: "302400.00",
      shareCapital: "25200.00",
      premium: "378000.00",
      remaining: "0.00",
    },
    claims: { reversal: "none", exercise: "full" },
  });
});
