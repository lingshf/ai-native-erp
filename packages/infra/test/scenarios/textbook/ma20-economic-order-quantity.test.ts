// FAMA-49 (D1142) AC 6: MA-20 is listed as a calculator on the economic order quantity page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/economic-order-quantity.test.ts); this layer checks the headline ones.
import {
  ma20EconomicOrderQuantity as sample,
  ma20Figures,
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

it("MA-20 is a calculator on the economic order quantity page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-20")).toEqual({
    id: "MA-20",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/economic-order-quantity",
    host: null,
    steps: [],
    figures: ma20Figures(sample),
  });
  expect(ma20Figures(sample)).toEqual([
    { key: "quantity", value: "600" },
    { key: "total", value: "2520.00" },
    { key: "reorderPoint", value: "80" },
  ]);
});

it("an interpret round trip carries Q 600, the year's total, the reorder point and 400's extra", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "economicOrderQuantity", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    quantity: "600",
    orders: "6.00",
    orderingCost: "1200.00",
    holdingCost: "1200.00",
    safetyStockCost: "120.00",
    total: "2520.00",
    leadDemand: "50.00",
    reorderPoint: "80",
    custom: { orderingCost: "1800.00", holdingCost: "800.00", total: "2720.00", extra: "200.00" },
  });
});
