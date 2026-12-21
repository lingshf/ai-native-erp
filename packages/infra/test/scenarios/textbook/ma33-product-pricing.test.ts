// FAMA-76 (D1310): MA-33 is listed as a calculator on the product-pricing page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test; this layer
// checks the headline ones.
import { ma33ProductPricing as sample, ma33Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-33 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-33")).toEqual({
    id: "MA-33",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/product-pricing",
    host: null,
    steps: [],
    figures: ma33Figures(sample),
  });
  expect(ma33Figures(sample)).toEqual([
    { key: "unitManufacturingCost", value: "140.00" },
    { key: "targetCost", value: "131.25" },
    { key: "costGap", value: "8.75" },
    { key: "fullCostPlusPrice", value: "182.00" },
    { key: "unitVariableCost", value: "100.00" },
    { key: "variableCostPlusPrice", value: "170.00" },
    { key: "unitFixedOverhead", value: "40.00" },
    { key: "unitTargetProfit", value: "43.75" },
  ]);
});

it("an interpret round trip carries the prices, the target cost and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "productPricing", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    unitVariableCost: "100.00",
    unitFixedOverhead: "40.00",
    unitManufacturingCost: "140.00",
    fullCostPlusPrice: "182.00",
    variableCostPlusPrice: "170.00",
    unitTargetProfit: "43.75",
    targetCost: "131.25",
    costGap: "8.75",
    claims: { gap: "aboveTarget", fullPrice: "aboveMarket" },
  });
});
