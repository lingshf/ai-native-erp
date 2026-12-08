import { interpretInstruction } from "@erp/core/application";
import {
  type FairValueInvestmentExpectation,
  fa17Contrasts,
  fa17FairValueInvestment as fa17,
  fa17Limits,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S52 `fairValueInvestment` (FAMA-35, D1068) AC 4 and 6: only the five inputs are sent; the server
// recomputes both columns and rows 1, 2 and m of the fair-value table. A field's N+1, 60 fair values,
// a sent result or any extra or missing key is a 400 that reaches no model, and nothing is written.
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
const body = (inputs: object = fa17.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "fairValueInvestment", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa17.inputs, ...change });

/** The hand-calculated result as the context sends it: rows 1, 2 and m, no entries. */
function contextResult(expected: FairValueInvestmentExpectation) {
  const { fairValueRows, schedule, fvtpl, fvoci, profitOrLossDifference } = expected;
  const excerpt = schedule.length <= 3 ? schedule : [schedule[0], schedule[1], schedule.at(-1)];
  return { fairValueRows, excerpt, fvtpl, fvoci, profitOrLossDifference };
}

/** §2.1 `fairValueInvestment` row: the inputs and FA-17's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "fairValueInvestment"),
  context: {
    scope: "fairValueInvestment",
    teaching: true,
    language: "zh",
    inputs: fa17.inputs,
    result: contextResult(fa17.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: fairValueInvestment sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "两列差在哪里？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["58000.00 = 45000.00 + 13000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("两列差在哪里？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("两列差在哪里？"));
    expect(Object.keys(adapter.calls[0]?.context ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
      JSON.stringify(contextResult(fa17.expected)),
    );
  }, 60_000);

it("fairValueInvestment case 2: a sale in the period of purchase sends no rows", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa17Contrasts.soldAtOnce.inputs));
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(
    JSON.stringify(contextResult(fa17Contrasts.soldAtOnce.expected)),
  );
  expect(shown).toMatchObject({ fairValueRows: 0, excerpt: [] });
});

it("fairValueInvestment at every limit sends rows 1, 2 and 59 of 59", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa17Limits.widest.inputs));
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(JSON.stringify(contextResult(fa17Limits.widest.expected)));
  expect(shown).toMatchObject({
    fairValueRows: 59,
    excerpt: [{ period: 1 }, { period: 2 }, { period: 59 }],
  });
});

it("fairValueInvestment rejects a sent result, 60 fair values, and extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { disposalPrice: _price, ...noPrice } = fa17.inputs;
  const { fairValues: _values, ...noFairValues } = fa17.inputs;
  const bodies = [
    body(fa17.inputs, {}, { result: contextResult(fa17.expected) }),
    withField({ result: contextResult(fa17.expected) }),
    withField({ note: "x" }),
    withField({ fairValues: Array(60).fill("1.00") }),
    withField({ fairValues: "515000.00" }),
    body(noPrice),
    body(noFairValues),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const amountBounds = (["transactionCosts", "dividends", "disposalPrice"] as const).flatMap(
  (field): [string, object, object][] => [
    [`${field} ≥ 0`, { [field]: "0.00" }, { [field]: "-0.01" }],
    [`${field} upper bound`, { [field]: MAX }, { [field]: PAST }],
    [`${field} places`, { [field]: "1.25" }, { [field]: "1.255" }],
  ],
);
it.each([
  ["purchase price > 0", { purchasePrice: "0.01" }, { purchasePrice: "0.00" }],
  ["purchase price upper bound", { purchasePrice: MAX }, { purchasePrice: PAST }],
  ["purchase price places", { purchasePrice: "1.25" }, { purchasePrice: "1.255" }],
  ...amountBounds,
  ["fair value ≥ 0", { fairValues: ["0.00"] }, { fairValues: ["-0.01"] }],
  ["fair value upper bound", { fairValues: [MAX] }, { fairValues: [PAST] }],
  ["fair value places", { fairValues: ["1.25"] }, { fairValues: ["1.255"] }],
  [
    "fair value count",
    { fairValues: Array(59).fill("1.00") },
    { fairValues: Array(60).fill("1.00") },
  ],
])("fairValueInvestment %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
