import { interpretInstruction } from "@erp/core/application";
import {
  fa9AllowanceAboveCost,
  fa9Contrasts,
  fa9InventoryWriteDown as fa9,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S44 `inventoryWriteDown` (FAMA-22, D979): only the items are sent; the server recomputes the
// write-down, refuses 0 items or an allowance above cost as invalid and 9..16 items as too large
// without AI, and 17 items, a field's N+1 or any extra key is a 400.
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
const body = (inputs: object = fa9.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "inventoryWriteDown", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const first = fa9.inputs.items[0];
const withItems = (count: number) => body({ items: Array.from({ length: count }, () => first) });
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

/** §2.1 `inventoryWriteDown` row: the inputs and FA-9's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "inventoryWriteDown"),
  context: {
    scope: "inventoryWriteDown",
    teaching: true,
    language: "zh",
    inputs: fa9.inputs,
    result: fa9.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: inventoryWriteDown sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "为什么要逐项计提？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["7836.45", "2836.45", "111063.55", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为什么要逐项计提？")]);
    expect(adapter.sent()).toEqual(expected("为什么要逐项计提？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa9.expected),
    );
  }, 60_000);

it("inventoryWriteDown answers a full reversal in English without the principles", async () => {
  const { target } = await start();
  const english = await askInterpret(
    target,
    body(fa9Contrasts.fullReversal.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("5000.00 is a reversal");
  expect(text).not.toContain("principles");
});

it("inventoryWriteDown refuses 0 items or an allowance above cost as invalid and 9 or 16 items as too large, without AI", async () => {
  const { target, adapter } = await start();
  const refusals = [
    [withItems(0), { path: ["items"], code: "items_out_of_range" }],
    [
      body(fa9AllowanceAboveCost.inputs),
      { path: ["items", "1", "existingAllowance"], code: "allowance_exceeds_cost" },
    ],
  ] as const;
  for (const [sent, issue] of refusals) {
    const response = await target.send("interpret", sent);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "invalid", issues: [issue] });
  }
  for (const count of [9, 16]) {
    const response = await target.send("interpret", withItems(count));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(tooLarge);
  }
  expect(adapter.calls).toEqual([]);
  expect(await askInterpret(target, withItems(8))).toMatchObject({ status: "answer" });
});

it("inventoryWriteDown rejects 17 items, a sent result and extra or missing fields with a 400", async () => {
  const { target, adapter } = await start();
  const { existingAllowance: _left, ...missing } = first;
  const bodies = [
    withItems(17),
    body(fa9.inputs, {}, { result: fa9.expected }),
    body({ ...fa9.inputs, result: fa9.expected }),
    body({ ...fa9.inputs, note: "x" }),
    body({ items: [{ ...first, note: "x" }] }),
    body({ items: [missing] }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const inItem = (field: string, value: string) => body({ items: [{ ...first, [field]: value }] });

it.each([
  ["cost", inItem("cost", "1000000000000.00"), inItem("cost", "1000000000000.01")],
  ["price", inItem("sellingPrice", "1000000000000.00"), inItem("sellingPrice", "1000000000000.01")],
  ["price ≥ 0", inItem("sellingPrice", "0"), inItem("sellingPrice", "-0.01")],
  ["to complete", inItem("costToComplete", "12.25"), inItem("costToComplete", "12.255")],
  ["selling costs", inItem("sellingCosts", "0"), inItem("sellingCosts", "-0.01")],
  ["existing", inItem("existingAllowance", "0"), inItem("existingAllowance", "-0.01")],
  // 41 UTF-16 units in 40 code points: the bound counts units.
  ["label", inItem("label", `${"天".repeat(38)}😀`), inItem("label", `${"天".repeat(39)}😀`)],
  ["blank label", inItem("label", "天"), inItem("label", "")],
])("inventoryWriteDown %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, at)).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
