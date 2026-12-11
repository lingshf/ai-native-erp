import { interpretInstruction } from "@erp/core/application";
import { ma5FlexibleBudget as ma5, ma6CapitalBudgeting as ma6 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S39 management accounting scopes (D903, AI epic §2.1): only the inputs are sent; the server
// recomputes the result and a page-sent result is a 400. FAMA-13 appends its cases below.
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
async function start(mode: keyof typeof modes) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const flexibleBody = (scope: object = { inputs: ma5.inputs }, overrides: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "flexibleBudget", ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** §2.1 `flexibleBudget` row: the fourteen inputs and MA-5's hand-calculated tables, nothing else. */
const flexibleExpected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "flexibleBudget"),
  context: {
    scope: "flexibleBudget",
    teaching: true,
    language: "zh",
    inputs: ma5.inputs,
    result: { status: "result", ...ma5.expected },
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: flexibleBudget sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        flexibleBody(undefined, { question: "为何利润下降？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        expect(result.text).toContain("\u22124,690.00");
        expect(result.text).toContain("2,000.00");
        expect(result.text).toContain("管理会计原理");
      }
    });
    expect(adapter.calls).toEqual([flexibleExpected("为何利润下降？")]);
    expect(adapter.sent()).toEqual(flexibleExpected("为何利润下降？"));
  }, 60_000);

it("flexibleBudget answers in English without the teaching section", async () => {
  const { target } = await start("demo");
  const result = await askInterpret(
    target,
    flexibleBody(undefined, { teaching: false, language: "en" }),
  );
  expect(result.status === "answer" && result.text).toMatch(/^Demo interpretation/u);
  expect(result.status === "answer" && result.text).toContain("\u22124,690.00");
  expect(result.status === "answer" && result.text).not.toContain("principles");
});

it("flexibleBudget demo says which verdicts were judged before rounding (D1157)", async () => {
  const { target } = await start("demo");
  const inputs = {
    ...ma5.inputs,
    ...{ budgetUnits: "1", actualUnits: "1", standardHoursPerUnit: "1" },
    ...{ variableOverheadRate: "0.005", actualHours: "2", actualVariableOverhead: "0.01" },
  };
  const answerFor = async (sent: object, language: string) => {
    const result = await askInterpret(target, flexibleBody({ inputs: sent }, { language }));
    if (result.status !== "answer") throw new Error(`expected an answer, got ${result.status}`);
    return result.text;
  };
  const answer = (language: string) => answerFor(inputs, language);
  const zhAnswer = await answer("zh");
  expect(zhAnswer).toContain("变动制造费用耗费差异 \u22120.01（持平*）");
  expect(zhAnswer).toContain("变动制造费用效率差异 0.01（不利）");
  expect(zhAnswer).toContain("（*按未舍入差异判定）。");
  const enAnswer = await answer("en");
  expect(enAnswer).toContain("variable overhead spending variance \u22120.01 (even*)");
  expect(enAnswer).toContain(" (*judged before rounding). ");
  expect(await answerFor(ma5.inputs, "en")).not.toContain("judged before rounding");
});

it("flexibleBudget tells the model verdicts are judged unrounded and to mention rounding", () => {
  const instruction = interpretInstruction(true, "flexibleBudget");
  expect(instruction).toContain("which is judged on the unrounded variance");
  expect(instruction).toContain(
    "when its `roundingNote` is true, say the shown amount is affected by rounding",
  );
  expect(instruction).toContain("for costs, actual above budget is unfavourable");
  expect(instruction).not.toContain("a positive variance is unfavourable");
});

it("flexibleBudget rejects a sent result and out-of-rule inputs without calling AI", async () => {
  const { target, adapter } = await start("demo");
  const { actualFixedOverhead: _, ...thirteen } = ma5.inputs;
  const bodies = [
    flexibleBody({ inputs: ma5.inputs, result: { status: "result", ...ma5.expected } }),
    flexibleBody({ inputs: { ...ma5.inputs, operatingProfit: "19310" } }),
    flexibleBody({ inputs: thirteen }),
    flexibleBody({ inputs: { ...ma5.inputs, budgetUnits: "0" } }),
    flexibleBody({ inputs: { ...ma5.inputs, standardHoursPerUnit: "0" } }),
    flexibleBody({ inputs: { ...ma5.inputs, actualMaterial: "30450.001" } }),
    flexibleBody({ inputs: { ...ma5.inputs, actualHours: "-1" } }),
    flexibleBody({ inputs: { ...ma5.inputs, fixedOverheadBudget: "1000000000000.01" } }),
    flexibleBody({ inputs: { ...ma5.inputs, actualHours: "1000000000000.000001" } }),
  ];
  for (const body of bodies) expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it("flexibleBudget accepts the limit with six places (N of review 6196887673)", async () => {
  const { target, adapter } = await start("demo");
  const inputs = { ...ma5.inputs, actualHours: "1000000000000.000000" };
  const result = await askInterpret(target, flexibleBody({ inputs }));
  expect(result).toMatchObject({ status: "answer" });
  expect(adapter.calls).toHaveLength(1);
});

const capitalBody = (scope: object = { inputs: ma6.inputs }, overrides: object = {}) => ({
  ...flexibleBody(undefined, overrides),
  scope: { kind: "capitalBudget", ...scope },
});
const {
  irr,
  shownPresentValueSum: _,
  roundedRowsNpv: __,
  npvAt20: ___,
  ...measures
} = ma6.expected;

/** §2.1 `capitalBudget` row: the three inputs and MA-6's hand-calculated measures and years. */
// AUDIT-12 (D1161) MA6-1: the sample's NPV is positive at its rate and its IRR has a value.
const capitalSampleClaims =
  "At `context.inputs.discountRate` percent the net present value is positive: say the project earns more than that rate.";
const capitalExpected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "capitalBudget")} ${capitalSampleClaims}`,
  context: {
    scope: "capitalBudget",
    teaching: true,
    language: "zh",
    inputs: ma6.inputs,
    result: { status: "result", ...measures, irr: { status: "value", rate: irr } },
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: capitalBudget sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, capitalBody(undefined, { question: "值得投吗？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const figure of ["19,932.82", "17.23%", "3.33"]) expect(result.text).toContain(figure);
        expect(result.text).toContain("管理会计原理");
      }
    });
    expect(adapter.calls).toEqual([capitalExpected("值得投吗？")]);
    expect(adapter.sent()).toEqual(capitalExpected("值得投吗？"));
  }, 60_000);

it("capitalBudget answers in English without the teaching section", async () => {
  const { target } = await start("demo");
  const result = await askInterpret(
    target,
    capitalBody(undefined, { teaching: false, language: "en" }),
  );
  expect(result.status === "answer" && result.text).toMatch(/^Demo interpretation/u);
  for (const figure of ["19,932.82", "17.23%", "3.33"])
    expect(result.status === "answer" && result.text).toContain(figure);
  expect(result.status === "answer" && result.text).not.toContain("principles");
});

it("capitalBudget answers 30 years and refuses 31 as too large, never cut (D904)", async () => {
  const { target, adapter } = await start("demo");
  const flowsOf = (count: number) => Array.from({ length: count }, () => "30000");
  const thirty = await askInterpret(
    target,
    capitalBody({ inputs: { ...ma6.inputs, cashFlows: flowsOf(30) } }),
  );
  expect(thirty).toMatchObject({ status: "answer" });
  const thirtyOne = { ...ma6.inputs, cashFlows: flowsOf(31) };
  expect(await askInterpret(target, capitalBody({ inputs: thirtyOne }))).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "scope_too_large" }],
  });
  expect(adapter.calls).toHaveLength(1);
});

it("capitalBudget lets 60 years and 4 rate places through the schema, not 61 or 5 (D912)", async () => {
  const { target, adapter } = await start("demo");
  const flowsOf = (count: number) => Array.from({ length: count }, () => "30000");
  const sixty = capitalBody({ inputs: { ...ma6.inputs, cashFlows: flowsOf(60) } });
  expect(await askInterpret(target, sixty)).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "scope_too_large" }],
  });
  const sixtyOne = capitalBody({ inputs: { ...ma6.inputs, cashFlows: flowsOf(61) } });
  expect((await target.send("interpret", sixtyOne)).status).toBe(400);
  const rate = (discountRate: string) => capitalBody({ inputs: { ...ma6.inputs, discountRate } });
  expect(await askInterpret(target, rate("10.1234"))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", rate("10.12345"))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});

it("capitalBudget rejects a sent result, extra fields and out-of-rule inputs without AI", async () => {
  const { target, adapter } = await start("demo");
  const { discountRate: _rate, ...two } = ma6.inputs;
  const bodies = [
    capitalBody({ inputs: ma6.inputs, result: { status: "result", npv: "1" } }),
    capitalBody({ inputs: { ...ma6.inputs, npv: "19932.82" } }),
    capitalBody({ inputs: two }),
    capitalBody({ inputs: { ...ma6.inputs, initialInvestment: "0" } }),
    capitalBody({ inputs: { ...ma6.inputs, initialInvestment: "1000000000000.01" } }),
    capitalBody({ inputs: { ...ma6.inputs, discountRate: "100.0001" } }),
    capitalBody({ inputs: { ...ma6.inputs, cashFlows: ["30000.001"] } }),
    capitalBody({ inputs: { ...ma6.inputs, cashFlows: [] } }),
  ];
  for (const body of bodies) expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it("capitalBudget accepts each limit exactly (N of D900)", async () => {
  const { target, adapter } = await start("demo");
  const inputs = {
    initialInvestment: "1000000000000",
    discountRate: "100",
    cashFlows: ["-1000000000000", "1000000000000.00"],
  };
  expect(await askInterpret(target, capitalBody({ inputs }))).toMatchObject({ status: "answer" });
  expect(adapter.calls).toHaveLength(1);
});
