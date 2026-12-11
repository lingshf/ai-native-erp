// FAMA-47 (D1136) AC 6: MA-19 is listed as a calculator on the cash budget page whose figures are
// the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/cash-budget.test.ts); this layer checks the headline figures.
import { ma19CashBudget as sample, ma19Figures, textbookSample } from "@erp/core/textbook";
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

it("MA-19 is a calculator on the cash budget page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-19")).toEqual({
    id: "MA-19",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/cash-budget",
    host: null,
    steps: [],
    figures: ma19Figures(sample),
  });
  expect(ma19Figures(sample)).toEqual([
    { key: "borrowed", value: "150000.00" },
    { key: "interest", value: "3400.00" },
    { key: "endingCash", value: "111600.00" },
  ]);
});

it("an interpret round trip carries the Q2 loan, its repayment and the year-end cash", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "cashBudget", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    quarters: [
      { borrowed: "0.00", ending: "70000.00" },
      { beforeFinancing: "-110000.00", borrowed: "150000.00", ending: "40000.00" },
      { repaid: "110000.00", interest: "2200.00", ending: "42800.00" },
      { repaid: "40000.00", interest: "1200.00", ending: "111600.00" },
    ],
    outstanding: [],
    endingCash: "111600.00",
  });
});
