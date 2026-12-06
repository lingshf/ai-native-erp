import { interpretInstruction } from "@erp/core/application";
import { fa7BadDebtAllowance as fa7, fa7Contrasts } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S42 `badDebtAllowance` (FAMA-18, D944): only the buckets and the balance before adjustment are
// sent; the server recomputes the allowance, refuses 0 buckets as invalid and 9..16 as too large
// without AI, and 17 buckets, a field's N+1 or any extra key is a 400.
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
const body = (inputs: object = fa7.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "badDebtAllowance", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const first = fa7.inputs.buckets[0];
const withBuckets = (count: number) =>
  body({ ...fa7.inputs, buckets: Array.from({ length: count }, () => first) });
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

/** §2.1 `badDebtAllowance` row: the inputs and FA-7's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "badDebtAllowance"),
  context: {
    scope: "badDebtAllowance",
    teaching: true,
    language: "zh",
    inputs: fa7.inputs,
    result: fa7.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: badDebtAllowance sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为什么要计提？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["10205.78", "3405.78", "6800.00", "271371.87", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为什么要计提？")]);
    expect(adapter.sent()).toEqual(expected("为什么要计提？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa7.expected),
    );
  }, 60_000);

it("badDebtAllowance answers a reversal in English and no receivables as not applicable", async () => {
  const { target, adapter } = await start();
  const english = await askInterpret(
    target,
    body(fa7Contrasts.reversal.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("1794.22 is reversed");
  expect(text).not.toContain("principles");
  expect(await askInterpret(target, body(fa7Contrasts.noReceivables.inputs))).toMatchObject({
    status: "answer",
  });
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: fa7Contrasts.noReceivables.expected,
  });
});

it("badDebtAllowance refuses 0 buckets as invalid and 9 or 16 as too large, without AI", async () => {
  const { target, adapter } = await start();
  const none = await target.send("interpret", withBuckets(0));
  expect(none.status).toBe(200);
  expect(await none.json()).toEqual({
    status: "invalid",
    issues: [{ path: ["buckets"], code: "buckets_out_of_range" }],
  });
  for (const count of [9, 16]) {
    const response = await target.send("interpret", withBuckets(count));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(tooLarge);
  }
  expect(adapter.calls).toEqual([]);
  expect(await askInterpret(target, withBuckets(8))).toMatchObject({ status: "answer" });
});

it("badDebtAllowance rejects 17 buckets, a sent result and extra or missing fields with a 400", async () => {
  const { target, adapter } = await start();
  const { existingAllowance: _left, ...missing } = fa7.inputs;
  const bodies = [
    withBuckets(17),
    body(fa7.inputs, {}, { result: fa7.expected }),
    body({ ...fa7.inputs, result: fa7.expected }),
    body({ ...fa7.inputs, note: "x" }),
    body({ ...fa7.inputs, buckets: [{ ...first, note: "x" }] }),
    body(missing),
    body({ ...fa7.inputs, buckets: [{ ...first, label: "a".repeat(41) }] }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const inBucket = (field: string, value: string) =>
  body({ ...fa7.inputs, buckets: [{ ...first, [field]: value }] });
const existing = (value: string) => body({ ...fa7.inputs, existingAllowance: value });

it.each([
  ["balance", inBucket("balance", "1000000000000.00"), inBucket("balance", "1000000000000.01")],
  ["balance ≥ 0", inBucket("balance", "0"), inBucket("balance", "-0.01")],
  ["balance places", inBucket("balance", "12.25"), inBucket("balance", "12.255")],
  ["rate", inBucket("rate", "100.00"), inBucket("rate", "100.01")],
  ["rate ≥ 0", inBucket("rate", "0"), inBucket("rate", "-0.01")],
  ["rate places", inBucket("rate", "0.01"), inBucket("rate", "0.001")],
  ["existing", existing("-1000000000000.00"), existing("-1000000000000.01")],
  ["existing > 0", existing("1000000000000.00"), existing("1000000000000.01")],
  // 41 UTF-16 units in 40 code points: the bound counts units.
  ["label", inBucket("label", `${"天".repeat(38)}😀`), inBucket("label", `${"天".repeat(39)}😀`)],
  ["blank label", inBucket("label", "天".repeat(40)), inBucket("label", " ")],
])("badDebtAllowance %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, at)).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
