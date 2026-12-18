// FAMA-70 (D1278): MA-29 is listed as a calculator on the funding-need-forecast page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test; this layer
// checks the headline ones.
import { calculateFundingNeedForecast } from "@erp/core/application";
import {
  ma29Contrasts,
  ma29Figures,
  ma29FundingNeedForecast as sample,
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

it("MA-29 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-29")).toEqual({
    id: "MA-29",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/funding-need-forecast",
    host: null,
    steps: [],
    figures: ma29Figures(sample),
  });
  expect(ma29Figures(sample)).toEqual([
    { key: "totalFinancingNeed", value: "800000.00" },
    { key: "retainedEarningsIncrease", value: "360000.00" },
    { key: "externalFinancing", value: "340000.00" },
  ]);
});

it("the contrasts hold c4 and a2, their claims as the calculation gives (D1288)", () => {
  const { declineNeedOffset: c4, surplusUnoffset: a2 } = ma29Contrasts;
  expect(c4.expected.claims).toEqual({ sales: "decrease", financing: "need", offsets: "present" });
  expect(a2.expected.claims).toEqual({
    sales: "increase",
    financing: "surplus",
    offsets: "absent",
  });
  for (const { inputs, expected } of [c4, a2])
    expect(calculateFundingNeedForecast(inputs).claims).toEqual(expected.claims);
});

it("an interpret round trip carries the forecast and the claims", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "fundingNeedForecast", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    salesChange: "2000000.00",
    operatingAssetIncrease: "1200000.00",
    operatingLiabilityIncrease: "400000.00",
    totalFinancingNeed: "800000.00",
    retainedEarningsIncrease: "360000.00",
    externalFinancing: "340000.00",
    claims: { sales: "increase", financing: "need", offsets: "present" },
  });
});
