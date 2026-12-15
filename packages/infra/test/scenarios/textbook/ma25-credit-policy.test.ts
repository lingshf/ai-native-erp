// FAMA-60 (D1232): MA-25 is listed as a calculator on the credit policy page whose figures are the
// sample's own hand-calculated constants, and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/credit-policy.test.ts); this layer checks the headline ones.
import { ma25CreditPolicy as sample, ma25Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-25 is a calculator on the credit policy page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-25")).toEqual({
    id: "MA-25",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/credit-policy",
    host: null,
    steps: [],
    figures: ma25Figures(sample),
  });
  expect(ma25Figures(sample)).toEqual([
    { key: "delta", value: "1664000.00" },
    { key: "current", value: "8776000.00" },
    { key: "proposed", value: "10440000.00" },
  ]);
});

it("an interpret round trip carries the three columns and the decision, no status", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "creditPolicy", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { status: _, ...whitelist } = sample.expected;
  expect(result).toEqual(whitelist);
});
