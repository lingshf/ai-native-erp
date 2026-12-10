import { interpretInstruction } from "@erp/core/application";
import { ma17Contrasts, ma17Service, ma17SupportAllocation as ma17 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S58 `supportAllocation` (FAMA-42, D1120) AC 3: only the raw input is sent, with no department
// name; the server recomputes the three methods. A field issue, a wrong shape, a sent result, a
// name or any other extra or missing key is a 400 that reaches no model, and nothing is written.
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
const body = (input: object = ma17.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "supportAllocation", input, ...scope },
  teaching: true,
  language: "zh",
});
const [maintenance, power] = ma17.inputs.services;
/** The sample with its second department (power) changed. */
const withPower = (change: object) =>
  body({ ...ma17.inputs, services: [maintenance, { ...power, ...change }] });
/** The sample with power's cost or its share to workshop 2 changed (keeping the row at 100 %). */
const powerCost = (cost: string) => withPower({ cost });
const powerShares = (toMaintenance: string, toWorkshop2: string) =>
  withPower({ toServices: [toMaintenance, ""], toProduction: ["0", toWorkshop2] });
/** `count` support departments, each giving all to the first production department. */
const supports = (count: number) =>
  body({
    services: Array.from({ length: count }, (_, i) =>
      ma17Service(
        "100.00",
        Array.from({ length: count }, (_, j) => (j === i ? "" : "0")),
        ["100", "0"],
      ),
    ),
    productionCount: 2,
  });
/** Two support departments and `count` production departments, all to the first. */
const productions = (count: number) => {
  const toProduction = Array.from({ length: count }, (_, k) => (k === 0 ? "100" : "0"));
  return body({
    services: [
      ma17Service("1.00", ["", "0"], toProduction),
      ma17Service("1.00", ["0", ""], toProduction),
    ],
    productionCount: count,
  });
};
/** A page result as the context carries it: without the UI's `status` discriminant. */
const outbound = ({ status: _ok, ...figures }: typeof ma17.expected) => figures;

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "supportAllocation"),
  context: {
    scope: "supportAllocation",
    teaching: true,
    language: "zh",
    input: ma17.inputs,
    result: outbound(ma17.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: supportAllocation sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么三种方法的结果不同？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["55277.78", "53111.11", "53877.55", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    const serialized = JSON.stringify(context);
    const { zh, en } = ma17.names;
    for (const name of [...zh.services, ...zh.production, ...en.services, ...en.production])
      expect(serialized).not.toContain(name);
    expect(serialized).not.toContain('"status"');
    const result = shownResult(adapter.calls[0]);
    expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(ma17.expected)));
    expect(keys(result)).toEqual([
      "services",
      "productionCount",
      "direct",
      "stepDown",
      "reciprocal",
      "costTotal",
      "mutualServices",
      "same",
      "receivesService",
    ]);
  }, 60_000);

it("supportAllocation recomputes case 7 on the server: amounts past 2⁵³", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(ma17Contrasts.large.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(outbound(ma17Contrasts.large.expected)),
  );
});

it("supportAllocation rejects a sent result, a name, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { productionCount: _, ...noCount } = ma17.inputs;
  const bodies = [
    body(ma17.inputs, { result: ma17.expected }),
    body(ma17.inputs, { inputs: ma17.inputs }),
    body({ ...ma17.inputs, result: ma17.expected }),
    withPower({ name: "供电" }),
    body({ ...ma17.inputs, names: ma17.names }),
    powerCost(""),
    withPower({ toProduction: ["40", "49.99"] }),
    body({
      ...ma17.inputs,
      services: [{ ...maintenance, toServices: ["", "100"], toProduction: ["0", "0"] }, power],
    }),
    withPower({ toServices: ["10", "0"] }),
    withPower({ toServices: ["10"] }),
    withPower({ toProduction: ["40", "50", "10"] }),
    body({ ...ma17.inputs, productionCount: 3 }),
    body(noCount),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const OVER = "1000000000.00";
it.each([
  ["cost 0.00 and −0.01", powerCost("0.00"), powerCost("-0.01")],
  ["cost at the limit", powerCost(MAX), powerCost(OVER)],
  ["a share of 100 and 100.01", powerShares("0", "100"), powerShares("-0.01", "100.01")],
  ["a share of 0 and −0.01", powerShares("10", "90"), powerShares("10.01", "-0.01")],
  ["three and four support departments", supports(3), supports(4)],
  ["two and one support department", supports(2), supports(1)],
  ["three and four production departments", productions(3), productions(4)],
  ["two and one production department", productions(2), productions(1)],
])("supportAllocation %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
