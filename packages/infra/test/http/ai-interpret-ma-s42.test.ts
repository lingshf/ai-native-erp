import { interpretInstruction } from "@erp/core/application";
import { ma9Contrasts, ma9SpecialOrder as ma9 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S42 `specialOrder` (FAMA-19, D945): only the eight inputs are sent; the server recomputes the
// incremental analysis, answers the three whole-set rules as invalid without AI, and a field's N+1,
// a sent result or any extra key is a 400.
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
const body = (inputs: object = ma9.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "specialOrder", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...ma9.inputs, ...change });

/** §2.1 `specialOrder` row: the inputs and MA-9's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "specialOrder"),
  context: {
    scope: "specialOrder",
    teaching: true,
    language: "zh",
    inputs: ma9.inputs,
    result: ma9.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: specialOrder sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为什么拒绝？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["-3000.00", "72000.00", "221.43", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为什么拒绝？")]);
    expect(adapter.sent()).toEqual(expected("为什么拒绝？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma9.expected),
    );
  }, 60_000);

it("specialOrder answers the accept contrast in English without the principles", async () => {
  const { target, adapter } = await start();
  const english = await askInterpret(
    target,
    body(ma9Contrasts.noDisplacement.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("45000.00");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: ma9Contrasts.noDisplacement.expected,
  });
});

it.each([
  [{ regularUnits: "10001" }, "regularUnits", "regular_exceeds_capacity"],
  [{ orderUnits: "0" }, "orderUnits", "zero_order_units"],
  [{ orderUnits: "10001" }, "orderUnits", "order_exceeds_capacity"],
])("specialOrder answers %j as invalid (%s) with a 200 and no AI", async (change, field, code) => {
  const { target, adapter } = await start();
  const response = await target.send("interpret", withField(change));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "invalid", issues: [{ path: [field], code }] });
  expect(adapter.calls).toEqual([]);
});

it("specialOrder rejects a sent result and extra, missing or long fields with a 400", async () => {
  const { target, adapter } = await start();
  const { fixedCost: _left, ...missing } = ma9.inputs;
  const bodies = [
    body(ma9.inputs, {}, { result: ma9.expected }),
    withField({ result: ma9.expected }),
    withField({ note: "x" }),
    body(missing),
    withField({ fixedCost: "1".repeat(41) }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  ["units", { capacityUnits: "1000000000" }, { capacityUnits: "1000000001" }],
  ["whole units", { capacityUnits: "10000" }, { capacityUnits: "10000.5" }],
  ["units ≥ 0", { regularUnits: "0" }, { regularUnits: "-1" }],
  ["amount", { regularPrice: "1000000000000.00" }, { regularPrice: "1000000000000.01" }],
  ["amount places", { unitVariableCost: "180.25" }, { unitVariableCost: "180.255" }],
  ["amount ≥ 0", { fixedCost: "0" }, { fixedCost: "-0.01" }],
])("specialOrder %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, withField(at))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
