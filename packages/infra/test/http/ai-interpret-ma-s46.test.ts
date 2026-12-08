import { interpretInstruction } from "@erp/core/application";
import { ma13Contrasts, ma13InvestmentCenter as ma13 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S46 `investmentCenter` (FAMA-26, D1007) AC 4 and 6: only the six fields are sent; the server
// recomputes the result, refuses a half-filled project without AI, and a field's N+1, a sent
// result or any extra or missing key is a 400. Interpreting writes nothing.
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
const body = (inputs: object = ma13.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "investmentCenter", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** §2.1 `investmentCenter` row: the inputs and MA-13's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "investmentCenter"),
  context: {
    scope: "investmentCenter",
    teaching: true,
    language: "zh",
    inputs: ma13.inputs,
    result: ma13.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: investmentCenter sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为何拒绝？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["20.00", "50000.00", "19.54", "9000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何拒绝？")]);
    expect(adapter.sent()).toEqual(expected("为何拒绝？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma13.expected),
    );
  }, 60_000);

it("investmentCenter sends three nulls without a project and answers in English", async () => {
  const { target, adapter } = await start();
  const { inputs, expected: loss } = ma13Contrasts.lossNoProject;
  const english = await askInterpret(target, body(inputs, { teaching: false, language: "en" }));
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("-5.00%");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    result: { ...loss, project: null, after: null, decision: null },
  });
});

it("investmentCenter refuses a half-filled project as invalid, without AI", async () => {
  const { target, adapter } = await start();
  const response = await target.send("interpret", body(ma13Contrasts.projectIncomplete.inputs));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    status: "invalid",
    issues: [{ path: ["projectInvestment"], code: "project_incomplete" }],
  });
  expect(adapter.calls).toEqual([]);
});

it("investmentCenter rejects a sent result and extra or missing fields with a 400", async () => {
  const { target, adapter } = await start();
  const { requiredRate: _rate, ...missing } = ma13.inputs;
  const bodies = [
    body(ma13.inputs, {}, { result: ma13.expected }),
    body({ ...ma13.inputs, result: ma13.expected }),
    body({ ...ma13.inputs, note: "x" }),
    body(missing),
    body({ ...ma13.inputs, sales: 2000000 }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const at = (field: string, value: string) => body({ ...ma13.inputs, [field]: value });

it.each([
  ["sales", at("sales", "1000000000000.00"), at("sales", "1000000000000.01")],
  ["sales floor", at("sales", "0.01"), at("sales", "0.00")],
  [
    "income",
    at("operatingIncome", "-1000000000000.00"),
    at("operatingIncome", "-1000000000000.01"),
  ],
  ["assets", at("averageAssets", "1000000000000.00"), at("averageAssets", "1000000000000.01")],
  ["rate", at("requiredRate", "100.00"), at("requiredRate", "100.01")],
  ["rate floor", at("requiredRate", "0"), at("requiredRate", "-0.01")],
  ["places", at("projectIncome", "54000.25"), at("projectIncome", "54000.255")],
  [
    "investment",
    at("projectInvestment", "1000000000000.00"),
    at("projectInvestment", "1000000000000.01"),
  ],
])("investmentCenter %s: N answers, N+1 is a 400 (D900)", async (_name, ok, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, ok)).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
