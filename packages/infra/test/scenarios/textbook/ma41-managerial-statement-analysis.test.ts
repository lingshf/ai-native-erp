// FAMA-89 (D1337): MA-41 is listed as a calculator on the managerial statement analysis page whose
// figures are the sample's own constants from the exact-fraction script; the sample's three tables
// are computed in full (summary 12, DuPont 16, substitution 5 values) and contrasts a–k, z′, u, o
// and r each give both years, the two middle steps, the effects and the claims; the whole-set
// rules x1–x3″ refuse a set with no answer; and an interpret round trip over HTTP shows the server
// recomputes the whitelist. This layer checks them through the application's exports.
import { calculateManagerialStatementAnalysis } from "@erp/core/application";
import {
  ma41Contrasts as contrasts,
  ma41Figures,
  ma41RuleBreaks,
  ma41ManagerialStatementAnalysis as sample,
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

it("MA-41 is a calculator on its own page quoting its exact figures", () => {
  expect(textbookSample("MA-41")).toEqual({
    id: "MA-41",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/managerial-statement-analysis",
    host: null,
    steps: [],
    figures: ma41Figures(sample),
  });
  expect(ma41Figures(sample)).toEqual([
    { key: "currentReturnOnEquity", value: "19.60" },
    { key: "leverageEffect", value: "2.10" },
    { key: "currentSpread", value: "7.00" },
    { key: "operatingEffect", value: "-1.50" },
  ]);
});

it("the sample's three tables in full: 12 summary, 16 DuPont and 5 substitution values", () => {
  const result = calculateManagerialStatementAnalysis(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sample.expected });
  expect(result).toMatchObject({
    prior: { equity: "1600000.00", netProfit: "312000.00", returnOnEquity: "19.50" },
    current: { equity: "1500000.00", netProfit: "294000.00", returnOnEquity: "19.60" },
    effects: { operating: "-1.50", interestRate: "-0.50", leverage: "2.10", total: "0.10" },
    claims: { spread: "positive", mainDriver: "leverage" },
  });
});

const named = {
  a: contrasts.operatingDown,
  b: contrasts.interestRateLeads,
  c: contrasts.tied,
  d: contrasts.negativeOperating,
  e: contrasts.negativeInterestRate,
  f: contrasts.negativeProfit,
  g: contrasts.negativeTied,
  h: contrasts.zeroSpread,
  j: contrasts.zeroInterestRate,
  k: contrasts.zeroTied,
  "z′": contrasts.spreadJustPositive,
  u: contrasts.unchanged,
  o: contrasts.zeroAtFloor,
  r: contrasts.roundingGap,
  "x2′": contrasts.interestAtHundred,
  "x3′": contrasts.leverageBelowHundred,
  w: contrasts.widest,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateManagerialStatementAnalysis(example.inputs)).toEqual({
    status: "calculated",
    ...example.expected,
  });
});

it("x1, x1′, x2, x2″, x3, x3″ and x1+x2: a set with no answer breaks a whole-set rule", () => {
  for (const { inputs, issues } of ma41RuleBreaks)
    expect(calculateManagerialStatementAnalysis(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: both years, the steps, effects and claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "managerialStatementAnalysis", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sample.expected);
});
