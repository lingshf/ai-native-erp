// FAMA-78 (D1312): MA-35 is listed as a calculator on the option-valuation page whose figures are
// the sample's own hand-calculated constants; contrasts a and b each change one claim; the
// whole-set rule x refuses r ≥ u; and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test; this layer
// checks the headline ones.
import { calculateOptionValuation } from "@erp/core/application";
import {
  ma35Contrasts as contrasts,
  ma35OptionValuation as sample,
  ma35Figures,
  ma35RuleBreaks,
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

it("MA-35 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-35")).toEqual({
    id: "MA-35",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/option-valuation",
    host: null,
    steps: [],
    figures: ma35Figures(sample),
  });
  expect(ma35Figures(sample)).toEqual([
    { key: "intrinsicValue", value: "0.00" },
    { key: "callValue", value: "6.45" },
    { key: "timeValue", value: "6.45" },
    { key: "hedgeRatio", value: "0.4815" },
    { key: "borrowing", value: "22.44" },
    { key: "upProbability", value: "0.5111" },
    { key: "putValue", value: "6.65" },
  ]);
});

it("the sample's full calculation, and a and b changing one claim each", () => {
  expect(calculateOptionValuation(sample.inputs)).toEqual(sample.expected);
  expect(calculateOptionValuation(contrasts.inTheMoney.inputs)).toMatchObject({
    callValue: "21.17",
    claims: { moneyness: "inTheMoney", timeValue: "hasTimeValue" },
  });
  expect(calculateOptionValuation(contrasts.noTimeValue.inputs)).toMatchObject({
    callValue: "20.00",
    timeValue: "0.00",
    claims: { moneyness: "inTheMoney", timeValue: "noTimeValue" },
  });
});

it("x: a risk-free rate not below the up move breaks the whole-set rule", () => {
  for (const { inputs } of ma35RuleBreaks)
    expect(calculateOptionValuation(inputs)).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "rate_not_below_up_move" }],
    });
});

it("an interpret round trip carries the replication, the put and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "optionValuation", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    upPrice: "75.00",
    downPrice: "48.00",
    upPayoff: "13.00",
    downPayoff: "0.00",
    hedgeRatio: "0.4815",
    borrowing: "22.44",
    callValue: "6.45",
    upProbability: "0.5111",
    putValue: "6.65",
    intrinsicValue: "0.00",
    timeValue: "6.45",
    claims: { moneyness: "notInTheMoney", timeValue: "hasTimeValue" },
  });
});
