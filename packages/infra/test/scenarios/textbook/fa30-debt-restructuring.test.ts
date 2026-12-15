// FAMA-59 (D1225): FA-30 is listed as a calculator on the debt restructuring page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/debt-restructuring.test.ts); this layer checks the headline ones.
import { fa30DebtRestructuring as sample, fa30Figures, textbookSample } from "@erp/core/textbook";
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

it("FA-30 is a calculator on the debt restructuring page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-30")).toEqual({
    id: "FA-30",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/debt-restructuring",
    host: null,
    steps: [],
    figures: fa30Figures(sample),
  });
  expect(fa30Figures(sample)).toEqual([
    { key: "creditorCost", value: "870000.00" },
    { key: "creditorLoss", value: "40000.00" },
    { key: "debtorGain", value: "300000.00" },
  ]);
});

it("an interpret round trip carries both sides' figures and the claims, no entries", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "debtRestructuring", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    method: "asset",
    creditor: { carrying: "900000.00", cost: "870000.00", gain: "-40000.00" },
    debtor: { gain: "300000.00" },
    claims: { creditor: "loss", debtor: "gain" },
  });
});
