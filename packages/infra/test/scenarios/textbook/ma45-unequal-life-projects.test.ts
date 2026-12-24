// FAMA-97 (D1362): MA-45 is listed as a calculator on the unequal-life projects page whose figures
// are the sample's own constants from the exact-fraction script; the sample's table is computed in
// full (five rows × projects A and B, 10 values, and the common period) and contrasts a–i, w, w″
// and w′ each give both columns, the common period and the claims; the whole-set rule refuses x1
// and x1′ with no answer; and an interpret round trip over HTTP shows the server recomputes the
// whitelist. This layer checks them through the application's exports.
import { calculateUnequalLifeProjects } from "@erp/core/application";
import {
  ma45Contrasts as contrasts,
  ma45Figures,
  ma45RuleBreaks,
  ma45UnequalLifeProjects as sample,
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

it("MA-45 is a calculator on its own page quoting its exact figures", () => {
  expect(textbookSample("MA-45")).toEqual({
    id: "MA-45",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/unequal-life-projects",
    host: null,
    steps: [],
    figures: ma45Figures(sample),
  });
  expect(ma45Figures(sample)).toEqual([
    { key: "annuityFactorA", value: "2.4869" },
    { key: "annuityFactorB", value: "4.3553" },
    { key: "netPresentValueA", value: "11908.34" },
    { key: "netPresentValueB", value: "14210.43" },
    { key: "equivalentAnnuityA", value: "4788.52" },
    { key: "equivalentAnnuityB", value: "3262.82" },
    { key: "commonPeriodValueA", value: "20855.25" },
    { key: "commonPeriodValueB", value: "14210.43" },
  ]);
});

it("the sample's table in full: five rows for each project, the common period, then the claims", () => {
  const result = calculateUnequalLifeProjects(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sample.expected });
  if (result.status !== "calculated") throw new Error("expected figures");
  const rows = [
    "annuityFactor",
    "netPresentValue",
    "equivalentAnnuity",
    "timesInvested",
    "commonPeriodValue",
  ] as const;
  expect(rows.map((row) => [result.projectA[row], result.projectB[row]])).toEqual([
    ["2.4869", "4.3553"],
    ["11908.34", "14210.43"],
    ["4788.52", "3262.82"],
    ["2", "1"],
    ["20855.25", "14210.43"],
  ]);
  expect(result.commonLife).toBe("6");
  expect(result.claims).toEqual({ choice: "projectA", naive: "misleads" });
});

const named = {
  a: contrasts.agreesA,
  b: contrasts.agreesB,
  c: contrasts.swapped,
  d: contrasts.bothZero,
  e: contrasts.equalAnnuities,
  f: contrasts.neitherAgrees,
  g: contrasts.neitherMisleads,
  h: contrasts.zeroB,
  i: contrasts.belowZeroA,
  w: contrasts.widestPeriod,
  "w″": contrasts.widestAmount,
  "w′": contrasts.aboveZeroB,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateUnequalLifeProjects(example.inputs)).toEqual({
    status: "calculated",
    ...example.expected,
  });
});

it("x1 and x1′: equal lives break the whole-set rule", () => {
  for (const { inputs, issues } of ma45RuleBreaks)
    expect(calculateUnequalLifeProjects(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: both columns, the common period and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "unequalLifeProjects", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sample.expected);
});
