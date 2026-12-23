// FAMA-91 (D1341): MA-42 is listed as a calculator on the working capital financing page whose
// figures are the sample's own constants from the exact-fraction script; the sample's two tables
// are computed in full (long-term sources, then 5 values at each point) and contrasts a–e, z′, z″,
// r, g′, o, x2′, w and w2 each give both points and the claims; the whole-set rules x1, x2 and
// x1+x2 refuse a set with no answer; and an interpret round trip over HTTP shows the server
// recomputes the whitelist. This layer checks them through the application's exports.
import { calculateWorkingCapitalFinancing } from "@erp/core/application";
import {
  ma42Contrasts as contrasts,
  ma42Figures,
  ma42RuleBreaks,
  ma42WorkingCapitalFinancing as sample,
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

it("MA-42 is a calculator on its own page quoting its exact figures", () => {
  expect(textbookSample("MA-42")).toEqual({
    id: "MA-42",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/working-capital-financing",
    host: null,
    steps: [],
    figures: ma42Figures(sample),
  });
  expect(ma42Figures(sample)).toEqual([
    { key: "longTermSources", value: "7500000.00" },
    { key: "troughRatio", value: "1.25" },
    { key: "peakRatio", value: "0.50" },
    { key: "troughIdleFunds", value: "500000.00" },
    { key: "peakTemporaryDebt", value: "2500000.00" },
  ]);
});

it("the sample's two tables in full: long-term sources, then 5 values at each point", () => {
  const result = calculateWorkingCapitalFinancing(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sample.expected });
  expect(result).toMatchObject({
    longTermSources: "7500000.00",
    trough: { totalAssets: "7000000.00", idleFunds: "500000.00", ratio: "1.25" },
    peak: { totalAssets: "10000000.00", temporaryDebt: "2500000.00", ratio: "0.50" },
    claims: { strategy: "conservative", peakBorrowing: "some" },
  });
});

const named = {
  a: contrasts.matching,
  b: contrasts.aggressive,
  c: contrasts.noPeakBorrowing,
  d: contrasts.matchingNoPeak,
  e: contrasts.peakCent,
  "z′": contrasts.troughJustAbove,
  "z″": contrasts.troughJustBelow,
  r: contrasts.roundedPeak,
  "g′": contrasts.sourcesEqualLongTermAssets,
  o: contrasts.lowerBounds,
  "x2′": contrasts.ratioHundred,
  w: contrasts.widest,
  w2: contrasts.widestDebt,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateWorkingCapitalFinancing(example.inputs)).toEqual({
    status: "calculated",
    ...example.expected,
  });
});

it("x1, x2 and x1+x2: a set with no answer breaks a whole-set rule", () => {
  for (const { inputs, issues } of ma42RuleBreaks)
    expect(calculateWorkingCapitalFinancing(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: long-term sources, both points and claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "workingCapitalFinancing", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sample.expected);
});
