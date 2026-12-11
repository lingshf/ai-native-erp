import { interpretInstruction } from "@erp/core/application";
import { fa21Contrasts, fa21RevenueRecognition as fa21 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S57 `revenueRecognition` (FAMA-41, D1103) AC 5: only the raw input is sent, with no obligation
// name; the server recomputes the allocation, the revenue and the gap. A field issue, a sent
// result, a name or any other extra or missing key is a 400 that reaches no model, and nothing is
// written.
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
const body = (input: object = fa21.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "revenueRecognition", input, ...scope },
  teaching: true,
  language: "zh",
});
const withField = (change: object) => body({ ...fa21.inputs, ...change });
const [equipment, installation] = fa21.inputs.obligations;
/** The sample with its first row changed. */
const withFirst = (change: object) =>
  withField({ obligations: [{ ...equipment, ...change }, ...fa21.inputs.obligations.slice(1)] });
const rows = (count: number) => withField({ obligations: Array(count).fill(installation) });
/** The claims the sample allows (D1145): a discount. */
const sampleClaims =
  "Claims allowed for this result: The stand-alone total exceeds the price by `discount`: say this discount is shared in proportion to the stand-alone prices.";

/** A page result as the context carries it: without the UI's `status` discriminant. */
const outbound = ({ status: _ok, ...figures }: typeof fa21.expected) => figures;

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "revenueRecognition")} ${sampleClaims}`,
  context: {
    scope: "revenueRecognition",
    teaching: true,
    language: "zh",
    input: fa21.inputs,
    result: outbound(fa21.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: revenueRecognition sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么差额是合同负债？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["66666.67", "77083.34", "12916.66", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    const serialized = JSON.stringify(context);
    for (const name of [...fa21.names.zh, ...fa21.names.en]) expect(serialized).not.toContain(name);
    const result = shownResult(adapter.calls[0]);
    expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(fa21.expected)));
    expect(keys(result)).toEqual([
      "transactionPrice",
      "sspTotal",
      "discount",
      "obligations",
      "recognisedTotal",
      "received",
      "gap",
      "gapSide",
      "assumption",
    ]);
  }, 60_000);

it("revenueRecognition recomputes case 7 on the server: 0.01 recognised at 50%", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa21Contrasts.halfIsAll.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(outbound(fa21Contrasts.halfIsAll.expected)),
  );
});

it("revenueRecognition rejects a sent result, a name, field issues, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { received: _, ...noReceived } = fa21.inputs;
  const bodies = [
    body(fa21.inputs, { result: fa21.expected }),
    body(fa21.inputs, { inputs: fa21.inputs }),
    withField({ result: fa21.expected }),
    withFirst({ name: "设备" }),
    withField({ transactionPrice: "" }),
    withField({ transactionPrice: "1".repeat(41) }),
    body(noReceived),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const OVER = "1000000000.00";
it.each([
  ["price 0.01 and 0.00", { transactionPrice: "0.01" }, { transactionPrice: "0.00" }],
  ["price at the limit", { transactionPrice: MAX }, { transactionPrice: OVER }],
  ["received 0.00 and −0.01", { received: "0.00" }, { received: "-0.01" }],
  ["received at the limit", { received: MAX }, { received: OVER }],
])("revenueRecognition %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});

const over = { method: "over", satisfied: false };
it.each([
  ["ssp 0.01 and 0.00", withFirst({ ssp: "0.01" }), withFirst({ ssp: "0.00" })],
  ["ssp at the limit", withFirst({ ssp: MAX }), withFirst({ ssp: OVER })],
  [
    "progress 100 and 100.01",
    withFirst({ ...over, progress: "100" }),
    withFirst({ ...over, progress: "100.01" }),
  ],
  [
    "progress 0 and −0.01",
    withFirst({ ...over, progress: "0" }),
    withFirst({ ...over, progress: "-0.01" }),
  ],
  [
    "a point row without and with progress",
    withFirst({ progress: "" }),
    withFirst({ progress: "50" }),
  ],
  [
    "an over-time row unsatisfied and satisfied",
    withFirst({ ...over, progress: "50" }),
    withFirst({ ...over, satisfied: true, progress: "50" }),
  ],
  ["five and six obligations", rows(5), rows(6)],
  ["one and no obligation", rows(1), rows(0)],
])("revenueRecognition %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
