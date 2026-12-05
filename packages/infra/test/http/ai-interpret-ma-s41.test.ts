import { interpretInstruction } from "@erp/core/application";
import {
  ma8NoUnitsCompleted as none,
  ma8OpeningNotCompleted as notCompleted,
  ma8ProcessCosting as ma8,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S41 `processCosting` (FAMA-17, D937): only the nine inputs are sent; the server recomputes both
// methods, answers FIFO's "not applicable" and a month with nothing completed, and refuses the
// whole-set problems as invalid without AI. Field N+1 and extra fields are 400s.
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
const body = (inputs: object = ma8.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "processCosting", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const changed = (fields: object) => body({ ...ma8.inputs, ...fields });

/** §2.1 `processCosting` row: the inputs and MA-8's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "processCosting"),
  context: {
    scope: "processCosting",
    teaching: true,
    language: "zh",
    inputs: ma8.inputs,
    result: ma8.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: processCosting sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "哪种方法更合适？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["49.00", "48.53", "10380.00", "10800.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("哪种方法更合适？")]);
    expect(adapter.sent()).toEqual(expected("哪种方法更合适？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma8.expected),
    );
  }, 60_000);

it("processCosting answers in English without the teaching section", async () => {
  const { target } = await start();
  const result = await askInterpret(target, body(undefined, { teaching: false, language: "en" }));
  const text = result.status === "answer" ? result.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  for (const quoted of ["49.00", "48.53", "10380.00", "10800.00"]) expect(text).toContain(quoted);
  expect(text).not.toContain("principles");
});

it("processCosting answers FIFO not applicable and a month with nothing completed", async () => {
  const { target, adapter } = await start();
  const partial = await askInterpret(target, body(notCompleted.inputs));
  expect(partial).toMatchObject({ status: "answer" });
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: {
      status: "value",
      fifo: { status: "notApplicable", reason: "openingNotCompleted" },
      difference: { status: "notApplicable", reason: "fifoNotApplicable" },
    },
  });
  const idle = await askInterpret(target, changed({ unitsStarted: "0", unitsCompleted: "200" }));
  expect(idle).toMatchObject({ status: "answer" });
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: { fifo: { status: "notApplicable", reason: "zeroEquivalentUnits" } },
  });
  const nothing = await askInterpret(target, body(none.inputs));
  const text = nothing.status === "answer" ? nothing.text : "";
  expect(text).toContain("本月无完工产品");
  expect(text).toContain("1500.00");
  expect(adapter.calls.at(-1)?.context).toMatchObject({ result: none.expected });
});

it("processCosting refuses each whole-set problem as invalid on the server, without AI (D937 ⑤)", async () => {
  const { target, adapter } = await start();
  const cases = [
    [{ unitsCompleted: "1201" }, ["unitsCompleted"], "completed_exceeds_available"],
    [{ openingUnits: "0" }, ["openingUnits"], "opening_cost_without_units"],
    [
      {
        ...{ openingUnits: "0", openingMaterials: "0", openingConversion: "0" },
        ...{ unitsCompleted: "0", endingCompletion: "0" },
      },
      ["conversion"],
      "zero_equivalent_units",
    ],
  ] as const;
  for (const [fields, path, code] of cases) {
    const response = await target.send("interpret", changed(fields));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "invalid", issues: [{ path, code }] });
  }
  expect(adapter.calls).toEqual([]);
});

it("processCosting rejects a sent result and extra or missing fields with a 400, without AI", async () => {
  const { target, adapter } = await start();
  const { endingCompletion: _left, ...missing } = ma8.inputs;
  const bodies = [
    body(ma8.inputs, {}, { result: ma8.expected }),
    body({ ...ma8.inputs, result: ma8.expected }),
    body({ ...ma8.inputs, note: "x" }),
    body(missing),
    changed({ openingUnits: "1".repeat(41) }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  ["completion", { openingCompletion: "100" }, { openingCompletion: "100.01" }],
  ["completion ≥ 0", { endingCompletion: "0" }, { endingCompletion: "-0.01" }],
  ["completion places", { endingCompletion: "12.25" }, { endingCompletion: "12.255" }],
  ["units", { unitsStarted: "1000000000" }, { unitsStarted: "1000000000.000001" }],
  ["units places", { unitsStarted: "1000.000001" }, { unitsStarted: "1000.0000001" }],
  ["amount", { currentMaterials: "1000000000000" }, { currentMaterials: "1000000000000.01" }],
  ["amount places", { currentConversion: "23000.25" }, { currentConversion: "23000.255" }],
])("processCosting %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, changed(at))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", changed(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
