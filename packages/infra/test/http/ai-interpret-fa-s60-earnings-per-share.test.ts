import { interpretInstruction } from "@erp/core/application";
import {
  fa23Contrasts,
  fa23EarningsPerShare as fa23,
  fa23FieldErrors,
  fa23Largest,
  fa23Option,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S60 `earningsPerShare` (FAMA-46, D1135 ④) AC 3: only the raw input is sent, in the wire schema's
// keys, by both the demo and the Copilot adapter; the server recomputes the result, and the
// Copilot instruction carries the claims decided for it after the fixed instruction. A field
// issue, a wrong shape, a sent result, a name or any other extra or missing key is a 400 that
// reaches no model, and nothing is written.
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
const body = (input: object = fa23.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "earningsPerShare", input, ...scope },
  teaching: true,
  language: "zh",
});
/** The page's result as the context carries it: without the UI's `status`. */
const outbound = ({ status: _ok, ...figures }: typeof fa23.expected) => figures;
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: earningsPerShare sends the raw input, the server's result and its claims`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么 C1 有稀释性？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["11500000.00", "0.98", "0.88", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    const [call] = adapter.calls;
    if ("sent" in adapter) expect(adapter.sent()).toEqual(call);
    expect(call?.prompt).toBe(question);
    const fixed = interpretInstruction(true, "earningsPerShare");
    expect(call?.instruction.startsWith(`${fixed} Claims for this result:`)).toBe(true);
    expect(call?.instruction).toContain("Including C1 lowers EPS to 0.88; C1 is dilutive.");
    expect(call?.instruction).not.toMatch(/antidilutive and is excluded|left out of the calc/u);
    const context = call?.context;
    expect(context).toEqual({
      scope: "earningsPerShare",
      teaching: true,
      language: "zh",
      input: fa23.inputs,
      result: outbound(fa23.expected),
    });
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    const result = context && "result" in context ? context.result : null;
    expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(fa23.expected)));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    for (const serialized of [context, ...sent].map((value) => JSON.stringify(value)))
      expect(serialized).not.toMatch(/"status"|"name"/u);
  }, 60_000);

it("earningsPerShare recomputes case 10 on the server with BigInt precision", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa23Largest.inputs));
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(fa23Largest.expected)));
});

it("earningsPerShare: case 2's Copilot instruction never says C1 is included", async () => {
  const { target, adapter } = await start("copilot");
  await askInterpret(target, body(fa23Contrasts.bondAntidilutive.inputs));
  const instruction = adapter.calls[0]?.instruction ?? "";
  expect(instruction).not.toMatch(/Including C1|C1 is dilutive/u);
  expect(instruction).toContain("C1 is antidilutive");
});

it("earningsPerShare rejects a sent result, a name, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { profit: _, ...noProfit } = fa23.inputs;
  const bodies = [
    body(fa23.inputs, { result: fa23.expected }),
    body({ ...fa23.inputs, result: fa23.expected }),
    body({ ...fa23.inputs, name: "某公司" }),
    body({ ...fa23.inputs, options: [{ ...fa23Option, name: "O1" }] }),
    body(fa23FieldErrors.sharesNotPositive),
    body(fa23FieldErrors.bondOutOfRange),
    body({ ...fa23.inputs, profit: "" }),
    body(noProfit),
    body({ ...fa23.inputs, openingShares: 10000000 }),
    body({ ...fa23.inputs, changes: [{ month: "4", shares: "2400000" }] }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const rows = <T>(count: number, row: T) => Array.from({ length: count }, () => row);
it.each([
  [
    "profit at the limit",
    body({ ...fa23.inputs, profit: MAX }),
    body({ ...fa23.inputs, profit: "1000000000.00" }),
  ],
  [
    "opening shares at the limit",
    body({ ...fa23.inputs, openingShares: "9999999999", changes: [] }),
    body({ ...fa23.inputs, openingShares: "10000000000", changes: [] }),
  ],
  [
    "four changes and five",
    body({ ...fa23.inputs, changes: rows(4, { month: 1, shares: "1" }) }),
    body({ ...fa23.inputs, changes: rows(5, { month: 1, shares: "1" }) }),
  ],
  [
    "two options and three",
    body({ ...fa23.inputs, options: rows(2, fa23Option) }),
    body({ ...fa23.inputs, options: rows(3, fa23Option) }),
  ],
])("earningsPerShare %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
