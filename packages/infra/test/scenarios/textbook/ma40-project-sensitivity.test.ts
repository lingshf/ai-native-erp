// FAMA-87 (D1332): MA-40 is listed as a calculator on the project-sensitivity page whose figures
// are the sample's own hand-calculated constants; the sample's three tables are computed in full
// and contrasts b–f, s1, s2, g, g′, h and k each give their NPV table, coefficients and claims;
// the whole-set rules h′, k′, z, z′, y and x refuse a set with no answer; and an interpret round
// trip over HTTP shows the server recomputes the whitelist. Every figure of every case is
// asserted in the core test too; this layer checks them through the application's exports.
import { calculateProjectSensitivity } from "@erp/core/application";
import {
  ma40Contrasts as contrasts,
  ma40Figures,
  ma40ProjectSensitivity as sample,
  ma40RuleBreaks,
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

/** The textbook's expectation as the result holds it: the NPV table, then each coefficient. */
function asResult({ coefficients, claims, ...table }: typeof sample.expected) {
  const variables = Object.fromEntries(
    Object.entries(coefficients).map(([variable, coefficient]) => [variable, { coefficient }]),
  );
  return { status: "calculated", ...table, variables, claims };
}

it("MA-40 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-40")).toEqual({
    id: "MA-40",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/project-sensitivity",
    host: null,
    steps: [],
    figures: ma40Figures(sample),
  });
  expect(ma40Figures(sample)).toEqual([
    { key: "netPresentValue", value: "82341.62" },
    { key: "priceBreakEven", value: "97.10" },
    { key: "priceCoefficient", value: "34.53" },
    { key: "unitVariableCostCoefficient", value: "-20.72" },
  ]);
});

it("the sample's three tables in full: the NPV table, break-even values and coefficients", () => {
  const result = calculateProjectSensitivity(sample.inputs);
  expect(result).toMatchObject(asResult(sample.expected));
  expect(result).toMatchObject({
    contributionMargin: "40.00",
    depreciation: "120000.00",
    operatingCashFlow: "180000.00",
    annuityFactor: "3.7908",
    presentValue: "682341.62",
    netPresentValue: "82341.62",
    variables: sample.variables,
  });
});

const named = {
  b: contrasts.volumeNext,
  c: contrasts.tied,
  d: contrasts.robust,
  e: contrasts.robustVolumeNext,
  f: contrasts.robustTied,
  s1: contrasts.lowerCost,
  s2: contrasts.lowerFixedCost,
  g: contrasts.priceAtTen,
  "g′": contrasts.priceBelowTen,
  h: contrasts.priceAtBound,
  k: contrasts.fixedCostAtBound,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateProjectSensitivity(example.inputs)).toMatchObject(asResult(example.expected));
});

it("h′, k′, z, z′, y and x: a set with no answer breaks a whole-set rule", () => {
  for (const { inputs, issues } of ma40RuleBreaks)
    expect(calculateProjectSensitivity(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: five figures, the variables and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "projectSensitivity", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    contributionMargin: "40.00",
    depreciation: "120000.00",
    operatingCashFlow: "180000.00",
    netPresentValue: "82341.62",
    annuityFactor: "3.7908",
    variables: sample.variables,
    claims: {
      runnerUp: "unitVariableCost",
      adverseTen: { kind: "fragile", variables: ["price", "volume", "unitVariableCost"] },
    },
  });
});
