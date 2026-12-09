// FAMA-37 (D1077) AC 1: FA-19 is listed as a calculator on the convertible bond page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/bond-payable.test.ts); this layer checks the headline figures only.
import { fa19BondPayable as sample, fa19Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-19 is a calculator on the convertible bond page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-19")).toEqual({
    id: "FA-19",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/bond-payable",
    host: null,
    steps: [],
    figures: fa19Figures(sample),
  });
  expect(fa19Figures(sample)).toEqual([
    { key: "liabilityComponent", value: "87011.57" },
    { key: "equityComponent", value: "12988.43" },
    { key: "capitalReserve", value: "94818.69" },
  ]);
});

it("an interpret round trip carries the split, the carrying amount and the capital reserve", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "bondPayable", inputs: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    liabilityComponent: "87011.57",
    equityComponent: "12988.43",
    carryingAtConversion: "91830.26",
    capitalReserve: "94818.69",
  });
});
