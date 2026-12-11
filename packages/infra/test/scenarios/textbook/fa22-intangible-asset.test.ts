// FAMA-43 (D1129) AC 6: FA-22 is listed as a calculator on the intangible assets page whose
// figures are the sample's own hand-calculated constants, and an interpret round trip over HTTP
// shows the server recomputes those values. Every cell is asserted once, in the core test
// (core/test/application/intangible-asset.test.ts); this layer checks the headline figures.
import { fa22Figures, fa22IntangibleAsset as sample, textbookSample } from "@erp/core/textbook";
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

it("FA-22 is a calculator on the intangible assets page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-22")).toEqual({
    id: "FA-22",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/intangible-assets",
    host: null,
    steps: [],
    figures: fa22Figures(sample),
  });
  expect(fa22Figures(sample)).toEqual([
    { key: "firstYearExpense", value: "590000.00" },
    { key: "capitalised", value: "1200000.00" },
    { key: "firstYearAmortisation", value: "90000.00" },
    { key: "impairmentLoss", value: "70000.00" },
  ]);
});

it("an interpret round trip carries the expense of year 1 and the impairment", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "intangibleAsset", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toMatchObject({
    expensed: { research: "300000.00", development: "200000.00", total: "500000.00" },
    capitalised: "1200000.00",
    impairment: {
      year: 3,
      recoverable: "800000.00",
      carryingBefore: "870000.00",
      loss: "70000.00",
    },
    firstYearExpense: "590000.00",
  });
});
