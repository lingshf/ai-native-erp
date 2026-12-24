// FAMA-95 (D1353): MA-44 is listed as a calculator on the gradual supply page whose figures are
// the sample's own constants from the exact-fraction script; the sample's table is computed in
// full (nine rows × making and buying, 18 values) and contrasts a, b, c, e, f, g, h, t, o and x3
// each give both columns and the claims; the whole-set rule refuses x1 and x2 with no answer; and
// an interpret round trip over HTTP shows the server recomputes the whitelist. This layer checks
// them through the application's exports.
import { calculateGradualSupply } from "@erp/core/application";
import {
  ma44Contrasts as contrasts,
  ma44Figures,
  ma44RuleBreaks,
  ma44GradualSupply as sample,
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

it("MA-44 is a calculator on its own page quoting its exact figures", () => {
  expect(textbookSample("MA-44")).toEqual({
    id: "MA-44",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/gradual-supply",
    host: null,
    steps: [],
    figures: ma44Figures(sample),
  });
  expect(ma44Figures(sample)).toEqual([
    { key: "makeLot", value: "3000.00" },
    { key: "deliveryDays", value: "60.00" },
    { key: "makeInventoryCost", value: "1440.00" },
    { key: "makeAcquisitionCost", value: "10800.00" },
    { key: "makeTotalCost", value: "12240.00" },
    { key: "buyLot", value: "300.00" },
    { key: "buyInventoryCost", value: "240.00" },
    { key: "buyAcquisitionCost", value: "14400.00" },
    { key: "buyTotalCost", value: "14640.00" },
  ]);
});

it("the sample's table in full: nine rows for making, eight for buying, then the claims", () => {
  const result = calculateGradualSupply(sample.inputs);
  expect(result).toEqual({ status: "calculated", ...sample.expected });
  if (result.status !== "calculated") throw new Error("expected figures");
  const rows = [
    "carryingCost",
    "lot",
    "peakStock",
    "averageStock",
    "lotsPerYear",
    "inventoryCost",
    "acquisitionCost",
    "totalCost",
  ] as const;
  expect(rows.map((row) => [result.make[row], result.buy[row]])).toEqual([
    ["0.60", "0.80"],
    ["3000.00", "300.00"],
    ["2400.00", "300.00"],
    ["1200.00", "150.00"],
    ["1.20", "12.00"],
    ["1440.00", "240.00"],
    ["10800.00", "14400.00"],
    ["12240.00", "14640.00"],
  ]);
  expect(result.make.deliveryDays).toBe("60.00");
  expect(result.claims).toEqual({ cheaper: "make", tradeOff: "yes" });
});

const named = {
  a: contrasts.lowSetup,
  b: contrasts.highSetup,
  c: contrasts.costlyMake,
  e: contrasts.sameTradeOff,
  f: contrasts.sameNoTradeOff,
  g: contrasts.inexactRoot,
  h: contrasts.halfUp,
  t: contrasts.equalShown,
  o: contrasts.least,
  x3: contrasts.justAboveUsage,
};
it.each(Object.entries(named))("%s: the full calculation and claims", (_, example) => {
  expect(calculateGradualSupply(example.inputs)).toEqual({
    status: "calculated",
    ...example.expected,
  });
});

it("x1 and x2: a daily output not above the daily usage breaks the whole-set rule", () => {
  for (const { inputs, issues } of ma44RuleBreaks)
    expect(calculateGradualSupply(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
});

it("an interpret round trip carries the whitelist: both columns and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "gradualSupply", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual(sample.expected);
});
