import { interpretInstruction } from "@erp/core/application";
import { fa6BankReconciliation as fa6, fa6Unbalanced } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S41 `bankReconciliation` (FAMA-16, D935): only the inputs are sent; the server recomputes the
// statement, refuses 11–20 items of a table as too large, and an unbalanced statement is answered.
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
const body = (inputs: object = fa6.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "bankReconciliation", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const empty = {
  bankCreditsNotBooked: [],
  bankDebitsNotBooked: [],
  depositsInTransit: [],
  outstandingPayments: [],
};
const items = (count: number) =>
  Array.from({ length: count }, (_item, at) => ({ memo: `第 ${at + 1} 笔`, amount: "1" }));
const withItem = (fields: object) => ({
  ...fa6.inputs,
  depositsInTransit: [{ ...fa6.inputs.depositsInTransit[0]!, ...fields }],
});
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

/** §2.1 `bankReconciliation` row: the inputs and FA-6's hand-calculated statement, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "bankReconciliation"),
  context: {
    scope: "bankReconciliation",
    teaching: true,
    language: "zh",
    inputs: fa6.inputs,
    result: fa6.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: bankReconciliation sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "平衡了吗？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["62000.00", "已平衡", "不作记账依据"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("平衡了吗？")]);
    expect(adapter.sent()).toEqual(expected("平衡了吗？"));
  }, 60_000);

it("bankReconciliation answers in English without the teaching section", async () => {
  const { target } = await start();
  const result = await askInterpret(target, body(undefined, { teaching: false, language: "en" }));
  const text = result.status === "answer" ? result.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("62000.00");
  expect(text).toContain("balanced");
  expect(text).not.toContain("principles");
});

it("bankReconciliation answers an unbalanced statement, quoting the difference", async () => {
  const { target, adapter } = await start();
  const unbalanced = await askInterpret(target, body(fa6Unbalanced.inputs));
  expect(unbalanced.status === "answer" && unbalanced.text).toContain("-50.00");
  const bare = { ...empty, bookBalance: fa6.inputs.bookBalance, bankBalance: "60300.00" };
  const differs = await askInterpret(target, body(bare));
  expect(differs.status === "answer" && differs.text).toContain("8300.00");
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: { verdict: "unbalanced", difference: "8300.00" },
  });
  const level = await askInterpret(target, body({ ...bare, bankBalance: "52000.00" }));
  // AUDIT-10 (D1159, FA6-1): no reconciling item, so the two already agree; nothing is adjusted.
  expect(level.status === "answer" && level.text).toContain("本期没有未达账项");
  expect(level.status === "answer" && level.text).toContain("本就一致，无需调节");
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: { verdict: "balanced", difference: "0.00" },
  });
});

it("bankReconciliation answers 10 items, refuses 11 and 20 as too large and 21 with a 400 (D912)", async () => {
  const { target, adapter } = await start();
  const tables = Object.keys(empty);
  for (const table of tables) {
    const sized = (count: number) => body({ ...fa6.inputs, [table]: items(count) });
    expect(await askInterpret(target, sized(10))).toMatchObject({ status: "answer" });
    expect(await askInterpret(target, sized(11))).toEqual(tooLarge);
    expect(await askInterpret(target, sized(20))).toEqual(tooLarge);
    expect((await target.send("interpret", sized(21))).status).toBe(400);
  }
  expect(adapter.calls).toHaveLength(tables.length);
});

it("bankReconciliation rejects a sent result and extra or missing fields with a 400, without AI", async () => {
  const { target, adapter } = await start();
  const { outstandingPayments: _left, ...missing } = fa6.inputs;
  const bodies = [
    body(fa6.inputs, {}, { result: fa6.expected }),
    body({ ...fa6.inputs, result: fa6.expected }),
    body(withItem({ extra: "1" })),
    body(missing),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const LIMIT = "1000000000000";
it.each([
  ["balance", { bookBalance: LIMIT }, { bookBalance: `${LIMIT}.01` }],
  ["overdraft", { bankBalance: `-${LIMIT}` }, { bankBalance: `-${LIMIT}.01` }],
  ["balance places", { bookBalance: "1.25" }, { bookBalance: "1.255" }],
])("bankReconciliation %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, body({ ...fa6.inputs, ...at }))).toMatchObject({
    status: "answer",
  });
  expect((await target.send("interpret", body({ ...fa6.inputs, ...past }))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});

it.each([
  ["amount", { amount: LIMIT }, { amount: `${LIMIT}.01` }],
  ["amount > 0", { amount: "0.01" }, { amount: "0" }],
  ["amount ≥ 0", { amount: "0.01" }, { amount: "-0.01" }],
  ["amount places", { amount: "0.10" }, { amount: "0.101" }],
  ["memo", { memo: "存".repeat(40) }, { memo: "存".repeat(41) }],
  ["memo as typed", { memo: ` ${"存".repeat(38)} ` }, { memo: ` ${"存".repeat(39)} ` }],
  ["memo outside the BMP", { memo: "𠀀".repeat(40) }, { memo: "𠀀".repeat(41) }],
  ["memo not blank", { memo: "存" }, { memo: "    " }],
])("bankReconciliation item %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, body(withItem(at)))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", body(withItem(past)))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});

it("bankReconciliation refuses a memo of 161 UTF-16 units (81 code points) at transport, without AI (D940 ②)", async () => {
  const { target, adapter } = await start();
  const memo = `${"𠀀".repeat(80)}a`;
  expect([memo.length, Array.from(memo).length]).toEqual([161, 81]);
  expect((await target.send("interpret", body(withItem({ memo })))).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
