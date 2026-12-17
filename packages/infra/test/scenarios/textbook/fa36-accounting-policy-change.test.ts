// FAMA-69 (D1271): FA-36 is listed as a calculator on the accounting-policy-change page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/accounting-policy-change.test.ts); this layer checks the headline ones.
import {
  fa36AccountingPolicyChange as sample,
  fa36Figures,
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

it("FA-36 is a calculator on the accounting-policy-change page quoting its figures", () => {
  expect(textbookSample("FA-36")).toEqual({
    id: "FA-36",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/accounting-policy-change",
    host: null,
    steps: [],
    figures: fa36Figures(sample),
  });
  expect(fa36Figures(sample)).toEqual([
    { key: "cumulativeEffect", value: "900000.00" },
    { key: "currentNetProfitEffect", value: "150000.00" },
  ]);
});

it("an interpret round trip carries the nine figures and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "accountingPolicyChange", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  const { status: _, ...whitelist } = sample.expected;
  expect(result).toEqual(whitelist);
  expect(result).toMatchObject({
    cumulativeEffect: "900000.00",
    currentNetProfitEffect: "150000.00",
    claims: { method: "retrospective_application", cumulative: "increase", current: "increase" },
  });
});
