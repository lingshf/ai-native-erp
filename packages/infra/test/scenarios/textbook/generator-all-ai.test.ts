// FAMA-09 (D880) acceptance 6: "✦ 讲解这个例子" for every sample, in both languages, sends exactly the
// sample's steps, its hand-calculated figures and — for a ledger sample — its host's adjusted trial,
// and the demo explanation quotes every figure. The figures below are written out from the sample
// files' constants and checked by hand (FAMA §4); nothing is read back from the system. Asking
// never writes, and a company that does not host the sample, or is not a sandbox, is refused.
import { interpretInstruction } from "@erp/core/application";
import { textbookSample } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../../src/demo-ai.ts";
import { aiHttpFixture } from "../../support/ai-http.ts";
import { recordingPort } from "../../support/ai-intent.ts";
import { askInterpret } from "../../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../../support/company-db-snapshot.ts";
import { generateAllSamples, textbookGenerator } from "../../support/textbook-generator.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const trial = (total: string) => ({ stage: "adjusted", debit: total, credit: total });
/** Per sample: the company asked (generation order TB01 FA-1, TB02 FA-2, TB03 MA-3, TB04 FA-37), steps, figures. */
const samples = {
  "FA-1": {
    company: "TB01",
    steps: 12,
    trial: trial("64200.00"),
    figures: {
      ...{ unadjustedTrial: "63000.00", adjustedTrial: "64200.00", postClosingTrial: "55500.00" },
      ...{ revenue: "13000.00", expense: "8700.00", profit: "4300.00" },
      ...{ assets: "55300.00", liabilities: "1000.00", equity: "54300.00" },
    },
  },
  "FA-2": {
    company: "TB02",
    steps: 7,
    trial: trial("12847.60"),
    figures: {
      ...{ netSales: "2520.00", costOfSales: "1400.00", grossProfit: "1120.00" },
      ...{ inventory: "600.00", vatPayable: "67.60", bank: "9740.00" },
      ...{ "receivable:2": "847.60", adjustedTrial: "12847.60" },
    },
  },
  "FA-3": {
    company: "TB01",
    steps: 12,
    trial: trial("64200.00"),
    figures: {
      ...{ operating: "-500.00", investing: "-12000.00" },
      ...{ financing: "50000.00", cashChange: "37500.00" },
    },
  },
  "MA-1": {
    company: "TB01",
    steps: 0,
    trial: null,
    figures: {
      ...{ unitContribution: "24.00", contributionRatio: "40.00", breakEvenVolume: "500.00" },
      ...{ breakEvenSales: "30000.00", marginOfSafetyRatio: "37.50", operatingLeverage: "2.67" },
    },
  },
  "MA-2": {
    company: "TB02",
    steps: 0,
    trial: null,
    figures: {
      ...{ standardCost: "50000.00", actualCost: "51770.00", materialsPrice: "-1050.00" },
      ...{ materialsQuantity: "1500.00", labourRate: "520.00", labourEfficiency: "800.00" },
    },
  },
  "MA-3": {
    company: "TB03",
    steps: 6,
    trial: trial("50000.00"),
    figures: {
      ...{ allocatedCost: "18000.00", salesProfitBefore: "24000.00" },
      ...{ designProfitBefore: "13000.00", salesProfitAfter: "16000.00" },
      ...{ designProfitAfter: "3000.00", totalProfit: "18000.00" },
    },
  },
  "MA-4": {
    company: "TB01",
    steps: 12,
    trial: trial("64200.00"),
    figures: {
      ...{ revenueVariance: "-2000.00", expenseVariance: "700.00", budgetProfit: "7000.00" },
      ...{ actualProfit: "4300.00", profitVariance: "-2700.00" },
    },
  },
} as const;
type SampleId = keyof typeof samples;
const ids = Object.keys(samples) as SampleId[];
const principles = { zh: "会计原理：", en: "Accounting principles:" } as const;
/** "-12000.00" → "-12,000.00", as the demo explanation prints amounts. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d)\.)/gu, ",");

async function generatedFixture() {
  tracking = trackSqliteConnections();
  const port = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(port.port, "demo");
  const generator = textbookGenerator(fixture.store, fixture.master, fixture.tradeDocs);
  expect(await generateAllSamples(generator)).toEqual({
    "FA-1": "TB01",
    "FA-2": "TB02",
    "MA-3": "TB03",
    "FA-37": "TB04",
  });
  return { target: fixture, calls: port.calls };
}
const body = (
  id: SampleId,
  language: "zh" | "en",
  teaching = true,
  company: string = samples[id].company,
) => ({
  company,
  month: "2026-01",
  scope: { kind: "scenario", sample: id },
  teaching,
  language,
});
const expectedContext = (id: SampleId, language: "zh" | "en", teaching: boolean) => ({
  scope: "scenario",
  teaching,
  language,
  sample: id,
  month: "2026-01",
  steps: textbookSample(id)?.steps,
  figures: Object.entries(samples[id].figures).map(([key, value]) => ({ key, value })),
  trial: samples[id].trial,
});

it("explains all seven samples in zh and en with exactly their figures, and never writes", async () => {
  const { target, calls } = await generatedFixture();
  await expectNoWritesTo(target.filename, async () => {
    for (const id of ids)
      for (const language of ["zh", "en"] as const) {
        const result = await askInterpret(target, body(id, language));
        expect(textbookSample(id)?.steps).toHaveLength(samples[id].steps);
        expect(calls.at(-1)).toEqual({
          mode: "interpret",
          prompt: "",
          instruction: interpretInstruction(true, "scenario"),
          context: expectedContext(id, language, true),
        });
        expect(result.status).toBe("answer");
        const text = result.status === "answer" ? result.text : "";
        expect(text.startsWith(language === "zh" ? "演示讲解：" : "Demo explanation:")).toBe(true);
        for (const value of Object.values(samples[id].figures))
          expect(text).toContain(grouped(value));
        expect(text).toContain(principles[language]);
      }
  });
  expect(calls).toHaveLength(ids.length * 2);
}, 60_000);

it("leaves out the principles when teaching is off", async () => {
  const { target, calls } = await generatedFixture();
  for (const id of ["FA-2", "MA-1"] as const) {
    const result = await askInterpret(target, body(id, "en", false));
    expect(calls.at(-1)?.context).toEqual(expectedContext(id, "en", false));
    expect(result.status === "answer" && result.text).not.toContain(principles.en);
  }
}, 60_000);

it("refuses a sandbox that does not host the sample and a real company, without AI or writes", async () => {
  const { target, calls } = await generatedFixture();
  await expectNoWritesTo(target.filename, async () => {
    for (const rejected of [
      body("FA-2", "zh", true, "TB01"),
      body("MA-3", "zh", true, "TB02"),
      body("FA-1", "en", true, "TB03"),
      body("MA-1", "zh", true, "AI"),
      body("FA-1", "zh", true, "AI"),
    ]) {
      const response = await target.send("interpret", rejected);
      expect(response.status).toBe(400);
      // Domain INVALID_INPUT; every 400 is serialised as INVALID_REQUEST (src/http/errors.ts).
      expect(await response.json()).toMatchObject({ code: "INVALID_REQUEST" });
    }
  });
  expect(calls).toEqual([]);
}, 60_000);
