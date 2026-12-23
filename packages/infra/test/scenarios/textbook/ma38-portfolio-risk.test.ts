// FAMA-83 (D1322): MA-38 is listed as a calculator on the portfolio-risk page whose figures are
// the sample's own hand-calculated constants; contrasts a and b each change the claim; f and f′
// show equal figures yet differ exactly; and an interpret round trip over HTTP shows the server
// recomputes those values. Every figure is asserted once, in the core test; this layer checks the
// headline ones.
import { calculatePortfolioRisk } from "@erp/core/application";
import {
  ma38Contrasts as contrasts,
  ma38Figures,
  ma38PortfolioRisk as sample,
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

it("MA-38 is a calculator on its own page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-38")).toEqual({
    id: "MA-38",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/portfolio-risk",
    host: null,
    steps: [],
    figures: ma38Figures(sample),
  });
  expect(ma38Figures(sample)).toEqual([
    { key: "portfolioReturn", value: "14.00" },
    { key: "portfolioStdDev", value: "12.65" },
    { key: "weightedStdDev", value: "16.00" },
  ]);
});

it("the sample's full calculation, and a and b changing the claim", () => {
  expect(calculatePortfolioRisk(sample.inputs)).toEqual(sample.expected);
  expect(calculatePortfolioRisk(contrasts.perfect.inputs)).toMatchObject({
    portfolioStdDev: "16.00",
    weightedStdDev: "16.00",
    claims: { diversification: "noReduction" },
  });
  expect(calculatePortfolioRisk(contrasts.opposite.inputs)).toMatchObject({
    portfolioStdDev: "4.00",
    claims: { diversification: "belowLowerAsset" },
  });
});

it("f and f′: equal shown figures, judged on the exact values", () => {
  expect(calculatePortfolioRisk(contrasts.shownEqual.inputs)).toEqual(
    contrasts.shownEqual.expected,
  );
  expect(calculatePortfolioRisk(contrasts.shownEqual.inputs)).toMatchObject({
    portfolioStdDev: "19.92",
    weightedStdDev: "19.92",
    claims: { diversification: "belowWeightedAverage" },
  });
  expect(calculatePortfolioRisk(contrasts.shownLower.inputs)).toEqual(
    contrasts.shownLower.expected,
  );
  expect(calculatePortfolioRisk(contrasts.shownLower.inputs)).toMatchObject({
    portfolioStdDev: "12.00",
    claims: { diversification: "belowLowerAsset" },
  });
});

it("an interpret round trip carries the four figures and the claim", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "portfolioRisk", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    weightB: "50.00",
    portfolioReturn: "14.00",
    portfolioStdDev: "12.65",
    weightedStdDev: "16.00",
    claims: { diversification: "belowWeightedAverage" },
  });
});
