import { interpretInstruction } from "@erp/core/application";
import {
  type FvociDebtExpectation,
  fa16Contrasts,
  fa16FvociDebt as fa16,
  fa16Refusals,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S51 `fvociDebt` (FAMA-34, D1059) AC 4 and 6: only the eight inputs are sent; the server recomputes
// the schedule excerpt, the disposal and the journal. A disposal field's N+1, a wrong count of fair
// values, a sent result or any extra or missing key is a 400; a whole set without an effective rate
// is still a 200 and is interpreted.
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
const body = (inputs: object = fa16.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "fvociDebt", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa16.inputs, ...change });

/** The hand-calculated result as the context sends it: rows 1, 2 and d, keys in order. */
function contextResult(expected: FvociDebtExpectation) {
  const { schedule, disposal, entries, ...head } = expected;
  const scheduleExcerpt =
    schedule.length <= 3 ? schedule : [schedule[0], schedule[1], schedule.at(-1)];
  return { ...head, scheduleExcerpt, disposal, entries };
}

/** §2.1 `fvociDebt` row: the inputs and FA-16's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "fvociDebt"),
  context: {
    scope: "fvociDebt",
    teaching: true,
    language: "zh",
    inputs: fa16.inputs,
    result: contextResult(fa16.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: fvociDebt sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为何要转出？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["312548.91", "450.86", "14451.09", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何要转出？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为何要转出？"));
    expect(Object.keys(adapter.calls[0]?.context ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    const shown = shownResult(adapter.calls[0]);
    expect(JSON.stringify(shown)).toBe(JSON.stringify(contextResult(fa16.expected)));
    expect(shown).toMatchObject({ scheduleRows: 3 });
  }, 60_000);

it("fvociDebt case 2: a first-period sale has a one-row excerpt and disposal period 1", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa16Contrasts.soldAfterOne.inputs));
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(
    JSON.stringify(contextResult(fa16Contrasts.soldAfterOne.expected)),
  );
  expect(shown).toMatchObject({ scheduleExcerpt: [{ period: 1 }], disposal: { period: 1 } });
});

it("fvociDebt held to maturity sends rows 1, 2 and 5 of five", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa16Contrasts.heldToMaturity.inputs));
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(
    JSON.stringify(contextResult(fa16Contrasts.heldToMaturity.expected)),
  );
  expect(shown).toMatchObject({ scheduleExcerpt: [{ period: 1 }, { period: 2 }, { period: 5 }] });
});

it("fvociDebt case 8 is a 200 whose result is FIN-1's four-key refusal", async () => {
  const { target, adapter } = await start();
  const result = await askInterpret(target, body(fa16Refusals.belowZero.inputs));
  expect(result).toMatchObject({ status: "answer" });
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(JSON.stringify(fa16Refusals.belowZero.expected));
  expect(Object.keys(shown ?? {})).toHaveLength(4);
});

it("fvociDebt rejects a sent result, a wrong count, and extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { disposalPrice: _price, ...noPrice } = fa16.inputs;
  const { fairValues: _values, ...noFairValues } = fa16.inputs;
  const bodies = [
    body(fa16.inputs, {}, { result: contextResult(fa16.expected) }),
    withField({ result: contextResult(fa16.expected) }),
    withField({ note: "x" }),
    withField({ fairValues: ["1050000.00"] }),
    withField({ fairValues: "1050000.00" }),
    body(noPrice),
    body(noFairValues),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
const four = ["1.00", "2.00", "3.00", "4.00"];
it.each([
  ["disposal period lower bound", { disposalPeriod: "1", fairValues: [] }, { disposalPeriod: "0" }],
  [
    "disposal period upper bound",
    { disposalPeriod: "5", fairValues: four },
    { disposalPeriod: "6", fairValues: [...four, "5.00"] },
  ],
  ["disposal period whole", {}, { disposalPeriod: "1.5" }],
  ["fair value count", {}, { fairValues: ["1.00", "2.00", "3.00"] }],
  ["fair value ≥ 0", { fairValues: ["0.00", "1.00"] }, { fairValues: ["-0.01", "1.00"] }],
  ["fair value upper bound", { fairValues: [MAX, MAX] }, { fairValues: [MAX, PAST] }],
  ["fair value places", { fairValues: ["1.25", "1.00"] }, { fairValues: ["1.255", "1.00"] }],
  ["price ≥ 0", { disposalPrice: "0.00" }, { disposalPrice: "-0.01" }],
  ["price upper bound", { disposalPrice: MAX }, { disposalPrice: PAST }],
  ["price places", { disposalPrice: "1.25" }, { disposalPrice: "1.255" }],
])("fvociDebt %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
