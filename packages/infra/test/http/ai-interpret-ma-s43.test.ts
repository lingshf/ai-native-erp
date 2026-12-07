import { interpretInstruction } from "@erp/core/application";
import { ma10Contrasts, ma10MakeOrBuy as ma10 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S43 `makeOrBuy` (FAMA-21, D959): only the eight inputs are sent; the server recomputes the
// relevant costs, and a field's N+1, a sent result or any extra key is a 400.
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
const body = (inputs: object = ma10.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "makeOrBuy", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...ma10.inputs, ...change });

/** §2.1 `makeOrBuy` row: the inputs and MA-10's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "makeOrBuy"),
  context: {
    scope: "makeOrBuy",
    teaching: true,
    language: "zh",
    inputs: ma10.inputs,
    result: ma10.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: makeOrBuy sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为什么外购？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["-20500.00", "30000.00", "79.86", "156000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为什么外购？")]);
    expect(adapter.sent()).toEqual(expected("为什么外购？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma10.expected),
    );
  }, 60_000);

it("makeOrBuy answers the no-rent contrast in English without the principles", async () => {
  const { target, adapter } = await start();
  const english = await askInterpret(
    target,
    body(ma10Contrasts.noRental.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("9500.00");
  expect(text).toContain("so make the part");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({ result: ma10Contrasts.noRental.expected });
});

it("makeOrBuy rejects a sent result and extra, missing or long fields with a 400", async () => {
  const { target, adapter } = await start();
  const { purchasePrice: _left, ...missing } = ma10.inputs;
  const bodies = [
    body(ma10.inputs, {}, { result: ma10.expected }),
    withField({ result: ma10.expected }),
    withField({ note: "x" }),
    body(missing),
    withField({ purchasePrice: "1".repeat(41) }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  ["units", { requiredUnits: "1000000000" }, { requiredUnits: "1000000001" }],
  ["units ≥ 1", { requiredUnits: "1" }, { requiredUnits: "0" }],
  ["whole units", { requiredUnits: "11000" }, { requiredUnits: "11000.5" }],
  ["amount", { purchasePrice: "1000000000000.00" }, { purchasePrice: "1000000000000.01" }],
  ["amount places", { directLabor: "22.25" }, { directLabor: "22.255" }],
  ["amount ≥ 0", { idleCapacityIncome: "0" }, { idleCapacityIncome: "-0.01" }],
])("makeOrBuy %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, withField(at))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
