import { interpretInstruction } from "@erp/core/application";
import { ma16Contrasts, ma16Refusals, ma16VariableCosting as ma16 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S56 `variableCosting` (FAMA-39, D1090) AC 4: only the nine raw inputs are sent; the server
// recomputes both statements, the fixed overhead moved through inventory and the difference. A
// field issue (either cross-field one too), a sent result or an extra or missing key is a 400 that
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
const body = (inputs: object = ma16.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "variableCosting", inputs, ...scope },
  teaching: true,
  language: "zh",
});
const withField = (change: object) => body({ ...ma16.inputs, ...change });

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "variableCosting"),
  context: {
    scope: "variableCosting",
    teaching: true,
    language: "zh",
    inputs: ma16.inputs,
    result: ma16.expected,
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: variableCosting sends the raw inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么两种方法利润不同？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["56000.00", "80000.00", "24000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "inputs", "result"]);
    const inputs = context && "inputs" in context ? context.inputs : null;
    expect(inputs).toStrictEqual(ma16.inputs);
    const result = shownResult(adapter.calls[0]) as typeof ma16.expected;
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma16.expected));
    expect(keys(result)).toEqual([
      "status",
      "variableCosting",
      "absorptionCosting",
      "endingInventory",
      "unitFixedOverheadShown",
      "beginningFixed",
      "endingFixed",
      "releasedFixed",
      "retainedCurrentFixed",
      "difference",
      "direction",
    ]);
    expect(keys(result.endingInventory)).toEqual(["units", "fromBeginning", "fromCurrent"]);
  }, 60_000);

it("variableCosting recomputes case 8 on the server: lower by 155,000.00", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(ma16Contrasts.releasedOutweighs.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(ma16Contrasts.releasedOutweighs.expected),
  );
});

it("variableCosting rejects a sent result, cross-field issues, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { salesUnits: _, ...noSales } = ma16.inputs;
  const bodies = [
    body(ma16.inputs, { result: ma16.expected }),
    withField({ result: ma16.expected }),
    withField({ note: "x" }),
    body(ma16Refusals.oversold.inputs),
    body(ma16Refusals.fixedWithoutUnits.inputs),
    withField({ unitPrice: "1".repeat(41) }),
    body(noSales),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const OVER = "1000000000.00";
it.each([
  ["price 0.01 and 0.00", { unitPrice: "0.01" }, { unitPrice: "0.00" }],
  ["price at the limit", { unitPrice: MAX }, { unitPrice: OVER }],
  [
    "overhead 0.00 and −0.01",
    { fixedManufacturingOverhead: "0.00" },
    { fixedManufacturingOverhead: "-0.01" },
  ],
  [
    "overhead at the limit",
    { fixedManufacturingOverhead: MAX },
    { fixedManufacturingOverhead: OVER },
  ],
  ["beginning units 0 and −1", { beginningUnits: "0" }, { beginningUnits: "-1" }],
  [
    "b without beginning units",
    { beginningFixedOverheadPerUnit: "0.00" },
    { beginningFixedOverheadPerUnit: "0.01" },
  ],
  ["production 1 and 0", { productionUnits: "1", salesUnits: "1" }, { productionUnits: "0" }],
  ["production at the limit", { productionUnits: "999999999" }, { productionUnits: "1000000000" }],
  ["sales up to the units available", { salesUnits: "10000" }, { salesUnits: "10001" }],
])("variableCosting %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
