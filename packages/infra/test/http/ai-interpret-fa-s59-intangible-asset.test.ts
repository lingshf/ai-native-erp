import { interpretInstruction } from "@erp/core/application";
import { fa22Contrasts, fa22IntangibleAsset as fa22, fa22Largest } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S59 `intangibleAsset` (FAMA-43, D1129) AC 3: only the raw input is sent, with no project name;
// the server recomputes the table. A field issue, a wrong shape, a sent result, a name or any
// other extra or missing key is a 400 that reaches no model, and nothing is written.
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
const body = (input: object = fa22.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "intangibleAsset", input, ...scope },
  teaching: true,
  language: "zh",
});
const withInput = (change: object) => body({ ...fa22.inputs, ...change });
const test = (year: string, recoverable = "800000.00") => ({ year, recoverable });
/** The claims the sample allows (D1145): an asset formed and impaired. */
const sampleClaims =
  "Claims allowed for this result: An intangible asset of `capitalised` is formed. It is impaired by `impairment.loss`.";

/** A page result as the context carries it: without the UI's `status` discriminant. */
const outbound = ({ status: _ok, ...figures }: typeof fa22.expected) => figures;

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "intangibleAsset")} ${sampleClaims}`,
  context: {
    scope: "intangibleAsset",
    teaching: true,
    language: "zh",
    input: fa22.inputs,
    result: outbound(fa22.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

/** D1129 ④'s whitelist, key by key and in order, at every level of the result. */
function expectWhitelist(result: unknown) {
  const shown = result as typeof fa22.expected;
  expect(keys(shown)).toEqual([
    "expensed",
    "capitalised",
    "lifeYears",
    "startMonth",
    "years",
    "impairment",
    "firstYearExpense",
  ]);
  expect(keys(shown.expensed)).toEqual(["research", "development", "total"]);
  for (const year of shown.years)
    expect(keys(year)).toEqual(["seq", "months", "amortisation", "impairment", "carryingEnd"]);
  expect(keys(shown.impairment)).toEqual(["year", "recoverable", "carryingBefore", "loss"]);
}

/**
 * D1129 claim table: the outbound instruction tells the model to quote year y + 1's exact amount
 * and never to call it every later year's, and keeps RA > CA apart from RA = CA.
 */
function expectImpairmentGates(instruction: string) {
  for (const gate of [
    "`years[impairment.year].amortisation`",
    "never call it the amount for each or every later year",
    "When `recoverable` is above `carryingBefore`, say the carrying amount is not raised",
    "when it equals `carryingBefore`, say there is no impairment, and do not call it higher",
  ])
    expect(instruction).toContain(gate);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: intangibleAsset sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "第一年为什么要计入 590,000 元？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["590000.00", "70000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    expectImpairmentGates(adapter.calls[0]?.instruction ?? "");
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    const input = context && "input" in context ? context.input : null;
    expect(keys(input)).toEqual([
      "research",
      "developmentExpensed",
      "developmentCapitalised",
      "lifeYears",
      "startMonth",
      "impairment",
    ]);
    expect(keys((input as typeof fa22.inputs).impairment)).toEqual(["year", "recoverable"]);
    const payload = "sent" in adapter ? JSON.stringify(adapter.sent()) : "";
    const serialized = JSON.stringify(context) + payload;
    for (const name of [fa22.names.zh, fa22.names.en]) expect(serialized).not.toContain(name);
    expect(serialized).not.toContain('"status"');
    const result = shownResult(adapter.calls[0]);
    expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(fa22.expected)));
    expectWhitelist(result);
  }, 60_000);

it("intangibleAsset recomputes on the server: an unticked test is null, case 9's 51 rows", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa22Contrasts.januaryStart.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(outbound(fa22Contrasts.januaryStart.expected)),
  );
  await askInterpret(target, body(fa22Largest.inputs));
  const largest = shownResult(adapter.calls[1]) as typeof fa22.expected;
  expect(largest.years).toHaveLength(fa22Largest.rowCount);
  expect(largest.firstYearExpense).toBe(fa22Largest.firstYearExpense);
});

it("intangibleAsset rejects a sent result, a name, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { lifeYears: _, ...noLife } = fa22.inputs;
  const bodies = [
    body(fa22.inputs, { result: fa22.expected }),
    body(fa22.inputs, { inputs: fa22.inputs }),
    withInput({ result: fa22.expected }),
    withInput({ name: fa22.names.zh }),
    withInput({ status: "ok" }),
    withInput({ research: "" }),
    withInput({ lifeYears: "0" }),
    withInput({ startMonth: "13" }),
    withInput({ impairment: test("11") }),
    withInput({ developmentCapitalised: "0.00" }),
    withInput({ impairment: { ...test("3"), loss: "70000.00" } }),
    withInput({ lifeYears: 10 }),
    body(noLife),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const OVER = "1000000000.00";
it.each([
  ["research 0.00 and −0.01", withInput({ research: "0.00" }), withInput({ research: "-0.01" })],
  ["an amount at the limit", withInput({ research: MAX }), withInput({ research: OVER })],
  ["a life of 50 and 51", withInput({ lifeYears: "50" }), withInput({ lifeYears: "51" })],
  [
    "a life of 1 and 0",
    withInput({ lifeYears: "1", impairment: null }),
    withInput({ lifeYears: "0" }),
  ],
  ["month 12 and 13", withInput({ startMonth: "12" }), withInput({ startMonth: "13" })],
  ["month 1 and 0", withInput({ startMonth: "1" }), withInput({ startMonth: "0" })],
  [
    "test year 10 and 11",
    withInput({ impairment: test("10") }),
    withInput({ impairment: test("11") }),
  ],
  ["test year 1 and 0", withInput({ impairment: test("1") }), withInput({ impairment: test("0") })],
])("intangibleAsset %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
