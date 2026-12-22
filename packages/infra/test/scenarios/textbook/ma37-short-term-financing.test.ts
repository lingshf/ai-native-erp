// FAMA-81 (D1319): MA-37 is listed as a calculator on the short-term-financing page whose figures
// are the sample's own hand-calculated constants; contrasts a and b each change the claim; the
// whole-set rule e refuses a credit period not after the discount period; and an interpret round
// trip over HTTP shows the server recomputes those values. Every figure is asserted once, in the
// core test; this layer checks the headline ones.
import { calculateShortTermFinancing } from "@erp/core/application";
import {
  ma37Contrasts as contrasts,
  ma37Figures,
  ma37RuleBreaks,
  ma37ShortTermFinancing as sample,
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

it("MA-37 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-37")).toEqual({
    id: "MA-37",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/short-term-financing",
    host: null,
    steps: [],
    figures: ma37Figures(sample),
  });
  expect(ma37Figures(sample)).toEqual([
    { key: "forgoCost", value: "36.73" },
    { key: "usableShare", value: "80.00" },
    { key: "effectiveLoanRate", value: "15.00" },
  ]);
});

it("the sample's full calculation, and a and b changing the claim", () => {
  expect(calculateShortTermFinancing(sample.inputs)).toEqual(sample.expected);
  expect(calculateShortTermFinancing(contrasts.forgo.inputs)).toMatchObject({
    forgoCost: "7.27",
    claims: { financing: "forgoDiscount" },
  });
  expect(calculateShortTermFinancing(contrasts.equal.inputs)).toMatchObject({
    forgoCost: "18.18",
    effectiveLoanRate: "18.18",
    claims: { financing: "indifferent" },
  });
});

it("e: a credit period not after the discount period breaks the whole-set rule", () => {
  for (const { inputs } of ma37RuleBreaks)
    expect(calculateShortTermFinancing(inputs)).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "credit_not_after_discount" }],
    });
});

it("an interpret round trip carries the three rates and the claim", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "shortTermFinancing", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    forgoCost: "36.73",
    usableShare: "80.00",
    effectiveLoanRate: "15.00",
    claims: { financing: "borrowToTakeDiscount" },
  });
});
