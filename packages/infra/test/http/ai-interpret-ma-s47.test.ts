import { interpretInstruction } from "@erp/core/application";
import { ma14Contrasts, ma14TransferPricing as ma14 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S47 `transferPricing` (FAMA-27, D1017) AC 4 and 6: only the seven fields are sent; the server
// recomputes the result, and a field's N+1, a sent result or any extra or missing key is a 400.
// Interpreting writes nothing.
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
const body = (inputs: object = ma14.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "transferPricing", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** §2.1 `transferPricing` row: the inputs and MA-14's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "transferPricing"),
  context: {
    scope: "transferPricing",
    teaching: true,
    language: "zh",
    inputs: ma14.inputs,
    result: ma14.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: transferPricing sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为何不转移？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["38.00", "50.00", "120000.00", "52.50", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何不转移？")]);
    expect(adapter.sent()).toEqual(expected("为何不转移？"));
    const sent = adapter.calls[0]?.context ?? {};
    expect(Object.keys(sent).sort()).toEqual(["inputs", "language", "result", "scope", "teaching"]);
    expect(Object.keys("inputs" in sent ? (sent.inputs as object) : {})).toHaveLength(7);
    expect(JSON.stringify("result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma14.expected),
    );
  }, 60_000);

it("transferPricing sends a null negotiated price without a range and answers in English", async () => {
  const { target, adapter } = await start();
  const { inputs, expected: none } = ma14Contrasts.noRange;
  const english = await askInterpret(target, body(inputs, { teaching: false, language: "en" }));
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("no price suits both divisions");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({ result: { ...none, negotiated: null } });
});

it("transferPricing rejects a sent result and extra or missing fields with a 400", async () => {
  const { target, adapter } = await start();
  const { markupRate: _rate, ...missing } = ma14.inputs;
  const bodies = [
    body(ma14.inputs, {}, { result: ma14.expected }),
    body({ ...ma14.inputs, result: ma14.expected }),
    body({ ...ma14.inputs, note: "x" }),
    body(missing),
    body({ ...ma14.inputs, quantity: 10000 }),
    body({ ...ma14.inputs, quantity: "" }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const at = (field: string, value: string) => body({ ...ma14.inputs, [field]: value });

it.each([
  ["quantity", at("quantity", "1000000000"), at("quantity", "1000000001")],
  ["quantity floor", at("quantity", "1"), at("quantity", "0")],
  ["quantity whole", at("quantity", "10000"), at("quantity", "10000.5")],
  ["idle", at("idleCapacity", "1000000000"), at("idleCapacity", "1000000001")],
  ["idle floor", at("idleCapacity", "0"), at("idleCapacity", "-1")],
  ["market", at("marketPrice", "1000000000.00"), at("marketPrice", "1000000000.01")],
  ["market floor", at("marketPrice", "0.01"), at("marketPrice", "0.00")],
  ["variable", at("variableCost", "1000000000.00"), at("variableCost", "1000000000.01")],
  ["variable floor", at("variableCost", "0"), at("variableCost", "-0.01")],
  ["fixed", at("fixedCostPerUnit", "1000000000.00"), at("fixedCostPerUnit", "1000000000.01")],
  ["markup", at("markupRate", "1000.00"), at("markupRate", "1000.01")],
  ["buyer", at("buyerOutsidePrice", "1000000000.00"), at("buyerOutsidePrice", "1000000000.01")],
  ["places", at("buyerOutsidePrice", "50.25"), at("buyerOutsidePrice", "50.255")],
  ["buyer floor", at("buyerOutsidePrice", "0.01"), at("buyerOutsidePrice", "0")],
])("transferPricing %s: N answers, N+1 is a 400 (D900)", async (_name, ok, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, ok)).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
