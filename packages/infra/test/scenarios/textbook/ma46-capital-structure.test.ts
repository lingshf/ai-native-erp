// FAMA-99 (D1365): MA-46 is listed as a calculator on the capital structure page whose figures
// are the sample's own constants from the exact-fraction script; the sample's tables are computed
// in full (four calculated rows × plans 1 to 3, 12 values, the after-tax EBIT, the leverage gain
// and the claims: 16 values in all) and contrasts a–h, r, k, w, w′ and x3′ each give all three
// plans, the gain and the claims; the whole-set rules refuse x1–x5 with no answer; and an
// interpret round trip over HTTP shows the server recomputes the whitelist. This layer checks
// them through the application's exports.
import { calculateCapitalStructure } from "@erp/core/application";
import {
  ma46CapitalStructure as sample,
  ma46Contrasts as contrasts,
  ma46Figures,
  ma46RuleBreaks,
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

it("MA-46 is a calculator on its own page quoting its exact figures", () => {
  expect(textbookSample("MA-46")).toEqual({
    id: "MA-46",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/capital-structure",
    host: null,
    steps: [],
    figures: ma46Figures(sample),
  });
  expect(ma46Figures(sample)).toEqual([
    { key: "enterpriseValue1", value: "34722222.22" },
    { key: "enterpriseValue2", value: "38125000.00" },
    { key: "enterpriseValue3", value: "37045454.55" },
    { key: "weightedAverageCost1", value: "10.80" },
    { key: "weightedAverageCost2", value: "9.84" },
    { key: "weightedAverageCost3", value: "10.12" },
    { key: "leverageGain", value: "3402777.78" },
    { key: "afterTaxEbit", value: "3750000.00" },
  ]);
});

it("the sample's tables in full: four rows for each plan, the EBIT, the gain, then the claims", () => {
  const result = calculateCapitalStructure(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sample.expected });
  if (result.status !== "calculated") throw new Error("expected figures");
  const rows = ["costOfEquity", "equityValue", "enterpriseValue", "weightedAverageCost"] as const;
  expect(rows.map((row) => [result.plan1[row], result.plan2[row], result.plan3[row]])).toEqual([
    ["10.80", "11.20", "13.20"],
    ["34722222.22", "28125000.00", "17045454.55"],
    ["34722222.22", "38125000.00", "37045454.55"],
    ["10.80", "9.84", "10.12"],
  ]);
  expect(result.afterTaxEbit).toBe("3750000.00");
  expect(result.leverageGain).toBe("3402777.78");
  expect(result.claims).toEqual({ best: "plan2", leverage: "adds" });
});

const named = {
  a: contrasts.noDebtBest,
  b: contrasts.mostDebtBest,
  c: contrasts.tieAdds,
  d: contrasts.tieNone,
  e: contrasts.firstAdds,
  f: contrasts.secondNone,
  g: contrasts.thirdNone,
  h: contrasts.thirdAdds,
  r: contrasts.roundedTie,
  k: contrasts.flatBeta,
  w: contrasts.widest,
  "w′": contrasts.tiniest,
  "x3′": contrasts.interestJustBelow,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateCapitalStructure(example.inputs)).toEqual({
    status: "calculated",
    ...example.expected,
  });
});

it("x1–x5: the market return and the interest break the whole-set rules", () => {
  for (const { inputs, issues } of ma46RuleBreaks)
    expect(calculateCapitalStructure(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: the three plans, the EBIT, gain and claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "capitalStructure", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sample.expected);
});
