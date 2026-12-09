import { interpretInstruction } from "@erp/core/application";
import {
  fa20Contrasts,
  fa20FixedAssetDepreciation as fa20,
  fa20ResidualAtCost,
  fa20Widest,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S55 `fixedAssetDepreciation` (FAMA-38, D1086) AC 4 and 6: only the four raw inputs are sent; the
// server recomputes D, each method's first year, rows 1, 2 and n of the selected method and the
// first-year entry. A field issue (the cross-field one too), a sent result or an extra or missing
// key is a 400 that reaches no model, and nothing is written.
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
const body = (inputs: object = fa20.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "fixedAssetDepreciation", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa20.inputs, ...change });

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "fixedAssetDepreciation"),
  context: {
    scope: "fixedAssetDepreciation",
    teaching: true,
    language: "zh",
    inputs: fa20.inputs,
    result: fa20.expected,
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: fixedAssetDepreciation sends the raw inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "为什么第 4 年变了？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["96000.00", "40000.00", "从第 4 年起", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected("为什么第 4 年变了？")]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为什么第 4 年变了？"));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "inputs", "result"]);
    const inputs = context && "inputs" in context ? context.inputs : null;
    expect(inputs).toStrictEqual(fa20.inputs);
    expect(keys(inputs)).toEqual(["cost", "residualValue", "usefulLifeYears", "method"]);
    const result = shownResult(adapter.calls[0]) as typeof fa20.expected;
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa20.expected));
    expect(keys(result)).toEqual([
      "status",
      "method",
      "depreciableAmount",
      "firstYear",
      "scheduleRows",
      "scheduleExcerpt",
      "switchYear",
      "cappedYear",
      "equalYears",
      "entry",
    ]);
    expect(keys(result.firstYear)).toEqual(["straightLine", "doubleDeclining", "sumOfYears"]);
    for (const row of result.scheduleExcerpt)
      expect(keys(row)).toEqual(["year", "opening", "depreciation", "accumulated", "closing"]);
    for (const line of result.entry ?? [])
      expect(keys(line)).toEqual(["account", "side", "amount"]);
  }, 60_000);

it("fixedAssetDepreciation sends one row for one year, rows 1, 2 and 50 of 50, no entry at 0", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa20Contrasts.oneYear.inputs));
  expect(shownResult(adapter.calls[0])).toMatchObject({ scheduleRows: 1, scheduleExcerpt: [{}] });
  await askInterpret(target, body(fa20Widest.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[1]))).toBe(JSON.stringify(fa20Widest.expected));
  await askInterpret(target, body(fa20Contrasts.cent.inputs));
  expect(shownResult(adapter.calls[2])).toMatchObject({ entry: null, equalYears: false });
});

it("fixedAssetDepreciation rejects a sent result, a cross-field issue, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { method: _method, ...noMethod } = fa20.inputs;
  const bodies = [
    body(fa20.inputs, {}, { result: fa20.expected }),
    withField({ result: fa20.expected }),
    withField({ note: "x" }),
    body(fa20ResidualAtCost),
    withField({ cost: "1".repeat(41) }),
    body(noMethod),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

// FAMA-40 (D1091) AC 4: units of production adds its three inputs and `unitsOfProduction` last,
// with no excerpt; units sent with another method (core: `not_applicable`, case 6) are a 400.
const byUnits = {
  ...fa20.inputs,
  cost: "300000.00",
  residualValue: "15000.00",
  method: "unitsOfProduction",
  totalUnits: "500000",
  priorUnits: "0",
  periodUnits: "4000",
};
it("fixedAssetDepreciation by units sends the three units and the period's six figures", async () => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", body(byUnits))).status).toBe(200);
  const context = adapter.calls[0]?.context;
  expect(context && "inputs" in context ? context.inputs : null).toStrictEqual(byUnits);
  const result = shownResult(adapter.calls[0]);
  expect(keys(result).slice(-2)).toEqual(["entry", "unitsOfProduction"]);
  expect(result).toMatchObject({ method: "unitsOfProduction", scheduleExcerpt: [] });
  expect(result && "unitsOfProduction" in result ? result.unitsOfProduction : null).toEqual({
    unitRateShown: "0.5700",
    priorAccumulated: "0.00",
    periodDepreciation: "2280.00",
    accumulated: "2280.00",
    carryingAmount: "297720.00",
    remainingDepreciable: "282720.00",
  });
});

it("fixedAssetDepreciation refuses units with another method and missing units (400)", async () => {
  const { target, adapter } = await start();
  const yearly = await target.send("interpret", body({ ...byUnits, method: "straightLine" }));
  expect(yearly.status).toBe(400);
  const { periodUnits: _period, ...short } = byUnits;
  const missing = await target.send("interpret", body(short));
  expect(missing.status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
it.each([
  [
    "cost 0.01 and 0.00",
    { cost: "0.01", residualValue: "0.00" },
    { cost: "0.00", residualValue: "0.00" },
  ],
  ["cost at the limit", { cost: MAX }, { cost: "1000000000.00" }],
  ["cost places", { cost: "100000.01" }, { cost: "100000.001" }],
  ["residual 0.00 and −0.01", { residualValue: "0.00" }, { residualValue: "-0.01" }],
  [
    "residual below the cost and at it",
    { residualValue: "99999.99" },
    { residualValue: "100000.00" },
  ],
  ["years 1 and 0", { usefulLifeYears: "1" }, { usefulLifeYears: "0" }],
  ["years 50 and 51", { usefulLifeYears: "50" }, { usefulLifeYears: "51" }],
  ["whole years", { usefulLifeYears: "5" }, { usefulLifeYears: "5.5" }],
  ["method", { method: "sumOfYears" }, { method: "unitsOfOutput" }],
])("fixedAssetDepreciation %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
