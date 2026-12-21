// FAMA-80 (D1316): MA-36 is listed as a calculator on the sustainable-growth page whose figures are
// the sample's own hand-calculated constants; contrasts a and b each change the claim; the
// whole-set rule f refuses ROE × b ≥ 100%; and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test; this layer checks the
// headline ones.
import { calculateSustainableGrowth } from "@erp/core/application";
import {
  ma36Contrasts as contrasts,
  ma36Figures,
  ma36RuleBreaks,
  ma36SustainableGrowth as sample,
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

it("MA-36 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-36")).toEqual({
    id: "MA-36",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/sustainable-growth",
    host: null,
    steps: [],
    figures: ma36Figures(sample),
  });
  expect(ma36Figures(sample)).toEqual([
    { key: "returnOnEquity", value: "20.00" },
    { key: "sustainableGrowth", value: "8.70" },
    { key: "requiredRetention", value: "53.57" },
  ]);
});

it("the sample's full calculation, and a and b changing the claim", () => {
  expect(calculateSustainableGrowth(sample.inputs)).toEqual(sample.expected);
  expect(calculateSustainableGrowth(contrasts.within.inputs)).toMatchObject({
    requiredRetention: "37.04",
    claims: { gap: "within" },
  });
  expect(calculateSustainableGrowth(contrasts.cannotClose.inputs)).toMatchObject({
    requiredRetention: "166.67",
    claims: { gap: "retentionCannotClose" },
  });
});

it("f: return on equity × retention of at least 100% breaks the whole-set rule", () => {
  for (const { inputs } of ma36RuleBreaks)
    expect(calculateSustainableGrowth(inputs)).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "retained_roe_not_below_one" }],
    });
});

it("an interpret round trip carries the three rates and the claim", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "sustainableGrowth", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    returnOnEquity: "20.00",
    sustainableGrowth: "8.70",
    requiredRetention: "53.57",
    claims: { gap: "retentionCloses" },
  });
});
