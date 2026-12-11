// FAMA-44 (D1130) AC 6: MA-18 is listed as a calculator on the joint products page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/joint-products.test.ts); this layer checks the headline figures.
import { ma18Figures, ma18JointProducts as sample, textbookSample } from "@erp/core/textbook";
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

it("MA-18 is a calculator on the joint products page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-18")).toEqual({
    id: "MA-18",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/joint-products",
    host: null,
    steps: [],
    figures: ma18Figures(sample),
  });
  expect(ma18Figures(sample)).toEqual([
    { key: "physicalJ1", value: "72000.00" },
    { key: "salesValueJ1", value: "80000.00" },
    { key: "netRealisableJ1", value: "83636.36" },
    { key: "incrementJ1", value: "18000.00" },
  ]);
});

it("an interpret round trip carries the three methods and the processing decision", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "jointProducts", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    physical: ["72000.00", "48000.00"],
    salesValue: ["80000.00", "40000.00"],
    netRealisable: ["83636.36", "36363.64"],
    decisions: [{ seq: 1, increment: "18000.00", choice: "process" }],
  });
});
