// FAMA-55 (D1192): FA-28 is listed as a calculator on the asset-group-impairment page whose figures
// are the sample's own hand-calculated constants, and an interpret round trip over HTTP shows the
// server recomputes those values. Every figure is asserted once, in the core test
// (core/test/application/asset-group-impairment.test.ts); this layer checks the headline ones.
import {
  fa28Figures,
  fa28AssetGroupImpairment as sample,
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

it("FA-28 is a calculator on the asset-group-impairment page quoting its hand-calculated figures", () => {
  expect(textbookSample("FA-28")).toEqual({
    id: "FA-28",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/asset-group-impairment",
    host: null,
    steps: [],
    figures: fa28Figures(sample),
  });
  expect(fa28Figures(sample)).toEqual([
    { key: "recoverable", value: "4000000.00" },
    { key: "loss", value: "1600000.00" },
    { key: "goodwillLoss", value: "600000.00" },
  ]);
});

it("an interpret round trip carries the group totals, the asset count and the claims, no rows", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  const answer = await askInterpret(fixture, {
    company: "AI",
    month: "2026-01",
    scope: { kind: "assetGroupImpairment", input: sample.inputs },
    teaching: false,
    language: "zh",
  });
  expect(answer).toMatchObject({ status: "answer" });
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(result).toEqual({
    recoverable: "4000000.00",
    groupCarrying: "5600000.00",
    loss: "1600000.00",
    goodwillLoss: "600000.00",
    assetLossTotal: "1000000.00",
    unallocated: "0.00",
    assetCount: 3,
    claims: {
      basis: "valueInUse",
      impairment: "some",
      goodwill: "full",
      floor: "some",
      cappedCount: 1,
      unallocated: "none",
    },
  });
});
