import {
  AiInterpretService,
  interpretInstruction,
  type AiInterpretContext,
} from "@erp/core/application";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { textbookGenerator } from "../support/textbook-generator.ts";

// FAMA-02b AC3 (D832 §2.1 FAMA-02 row, D842): exactly this leaves for the model, in both modes.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort("Synthetic explanation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
/** The AI fixture plus TB01, a generated teaching-sample company. */
async function sampleCompany(mode: keyof typeof modes) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  const generator = textbookGenerator(fixture.store, fixture.master, fixture.tradeDocs);
  const company = await generator.create("FA-1");
  expect(company.code).toBe("TB01");
  await generator.postSamples(company.code);
  return { target: fixture, adapter };
}
const body = (overrides: object = {}) => ({
  company: "TB01",
  month: "2026-01",
  scope: { kind: "scenario", sample: "FA-1" },
  teaching: true,
  language: "zh",
  ...overrides,
});

/**
 * Hand-written from the §2.1 FAMA-02 row and FA-1's constants (FAMA §4); FAMA-09 (D880) turned
 * `expected` into the same `figures` list every sample sends. Nothing else is sent.
 */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "scenario"),
  context: {
    scope: "scenario",
    teaching: true,
    language: "zh",
    sample: "FA-1",
    month: "2026-01",
    steps: sample.steps.map(({ id, description }) => ({ id, description })),
    figures: [
      { key: "unadjustedTrial", value: "63000.00" },
      { key: "adjustedTrial", value: "64200.00" },
      { key: "postClosingTrial", value: "55500.00" },
      { key: "revenue", value: "13000.00" },
      { key: "expense", value: "8700.00" },
      { key: "profit", value: "4300.00" },
      { key: "assets", value: "55300.00" },
      { key: "liabilities", value: "1000.00" },
      { key: "equity", value: "54300.00" },
    ],
    trial: { stage: "adjusted", debit: "64200.00", credit: "64200.00" },
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the hand-written scenario payload for a generated sample company`, async () => {
    const { target, adapter } = await sampleCompany(mode);
    const result = await askInterpret(target, body({ question: " 为什么要调整？ " }));
    expect(result).toMatchObject({ status: "answer" });
    expect(adapter.calls).toEqual([expected("为什么要调整？")]);
    expect(adapter.sent()).toEqual(expected("为什么要调整？"));
    if (mode === "demo" && result.status === "answer") expect(result.text).toMatch(/^演示讲解/u);
  }, 60_000);

it("rejects a real company, another month and an unknown sample without calling AI or writing", async () => {
  const { target, adapter } = await sampleCompany("demo");
  await expectNoWritesTo(target.filename, async () => {
    for (const rejected of [
      body({ company: "AI" }),
      body({ month: "2026-02" }),
      body({ scope: { kind: "scenario", sample: "FA-99" } }),
      body({ scope: { kind: "scenario", sample: "FA-1", stage: "adjusted" } }),
    ])
      expect((await target.send("interpret", rejected)).status).toBe(400);
  });
  expect(adapter.calls).toEqual([]);
});

it("AC6: an existing ineligible company without the sample month is 400, an unknown one 404", async () => {
  const { target, adapter } = await sampleCompany("demo");
  const { month: _, ...settings } = sample.company;
  for (const [code, sandbox] of [
    ["REAL27", false],
    ["SB27", true],
  ] as const)
    await fixture?.master.createCompany({ ...settings, code, year: 2027, sandbox });
  await expectNoWritesTo(target.filename, async () => {
    for (const company of ["REAL27", "SB27"])
      expect((await target.send("interpret", body({ company }))).status, company).toBe(400);
    expect((await target.send("interpret", body({ company: "NOPE" }))).status).toBe(404);
  });
  expect(adapter.calls).toEqual([]);
});

it("returns scope_too_large past 30 steps and never calls AI", async () => {
  const steps = Array.from({ length: 31 }, (_, index) => ({ id: `${index}`, description: "x" }));
  const context = { ...expected("").context, steps } as AiInterpretContext;
  const port = recordingPort(new DemoAiAdapter());
  const service = new AiInterpretService({ context: async () => context }, port.port);
  const request = { ...body(), scope: { kind: "scenario" as const, sample: "FA-1" } };
  expect(await service.interpret({ ...request, language: "zh" })).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "scope_too_large" }],
  });
  expect(port.calls).toEqual([]);
});
