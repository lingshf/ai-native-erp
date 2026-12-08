import { interpretInstruction } from "@erp/core/application";
import { ma15JobCosting as ma15 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S48 `jobCosting` (FAMA-29, D1031) AC 4 and 6: only the inputs are sent; the server recomputes the
// job costs. There is no whole-set rule, so every refusal is a 400: a field's N+1, a job count
// outside 1–5, an unknown status, units of 1.5, a sent result or any extra or missing key.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const modes = {
  demo() {
    return { ...recordingPort(new DemoAiAdapter()), provider: "demo" as const };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (inputs: object = ma15.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "jobCosting", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...ma15.inputs, ...change });
const [firstJob] = ma15.inputs.jobs;
if (!firstJob) throw new Error("MA-15 has jobs");
const withFirstJob = (change: object) =>
  body({ ...ma15.inputs, jobs: [{ ...firstJob, ...change }, ...ma15.inputs.jobs.slice(1)] });
const jobs = (count: number) => Array.from({ length: count }, () => firstJob);

/** §2.1 `jobCosting` row: the inputs and MA-15's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "jobCosting"),
  context: {
    scope: "jobCosting",
    teaching: true,
    language: "zh",
    inputs: ma15.inputs,
    result: ma15.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: jobCosting sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为何少分配？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["30.0000", "61500.00", "2000.00", "102000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何少分配？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为何少分配？"));
    const sent = adapter.calls[0]?.context;
    expect(Object.keys(sent ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma15.expected),
    );
  }, 60_000);

it("jobCosting rejects a sent result, extra or missing keys, 0 or 6 jobs, an unknown status and units of 1.5", async () => {
  const { target, adapter } = await start();
  const { actualOverhead: _left, ...missing } = ma15.inputs;
  const { units: _units, ...jobMissing } = firstJob;
  const bodies = [
    body(ma15.inputs, {}, { result: ma15.expected }),
    withField({ result: ma15.expected }),
    withField({ note: "x" }),
    body(missing),
    withFirstJob({ note: "x" }),
    withField({ jobs: [jobMissing] }),
    withField({ jobs: [] }),
    withField({ jobs: jobs(6) }),
    withFirstJob({ status: "shipped" }),
    withFirstJob({ units: "1.5" }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
it.each([
  [
    "budgeted hours lower bound",
    withField({ budgetedLabourHours: "0.01" }),
    withField({ budgetedLabourHours: "0.00" }),
  ],
  [
    "budgeted hours upper bound",
    withField({ budgetedLabourHours: MAX }),
    withField({ budgetedLabourHours: PAST }),
  ],
  [
    "budgeted overhead ≥ 0",
    withField({ budgetedOverhead: "0" }),
    withField({ budgetedOverhead: "-0.01" }),
  ],
  [
    "actual overhead upper bound",
    withField({ actualOverhead: MAX }),
    withField({ actualOverhead: PAST }),
  ],
  ["job amount ≥ 0", withFirstJob({ directLabour: "0" }), withFirstJob({ directLabour: "-0.01" })],
  [
    "job amount upper bound",
    withFirstJob({ directMaterials: MAX }),
    withFirstJob({ directMaterials: PAST }),
  ],
  ["hours ≥ 0", withFirstJob({ labourHours: "0" }), withFirstJob({ labourHours: "-0.01" })],
  ["units lower bound", withFirstJob({ units: "1" }), withFirstJob({ units: "0" })],
  [
    "units upper bound",
    withFirstJob({ units: "1000000000" }),
    withFirstJob({ units: "1000000001" }),
  ],
  [
    "amount places",
    withField({ actualOverhead: "63500.25" }),
    withField({ actualOverhead: "63500.255" }),
  ],
  ["jobs lower bound", withField({ jobs: jobs(1) }), withField({ jobs: [] })],
  ["jobs upper bound", withField({ jobs: jobs(5) }), withField({ jobs: jobs(6) })],
])("jobCosting %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  expect((await target.send("interpret", past)).status).toBe(400);
});
