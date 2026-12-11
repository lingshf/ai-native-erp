import { interpretInstruction } from "@erp/core/application";
import { fa13ConsolidationElimination as fa13, fa13Refusals } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S49 `consolidationElimination` (FAMA-31, D1046) AC 4 and 6: only the nine inputs are sent; the
// server recomputes the worksheet. A field's N+1, a sent result or any extra or missing key is a
// 400; the whole-set rules (case 6) are the result's 200 `invalid` without the AI (D912).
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
const body = (inputs: object = fa13.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "consolidationElimination", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa13.inputs, ...change });

/**
 * The claims the sample allows (AUDIT-05, D1152): an income share and a dividend, and all four
 * entries with both lines of the income elimination. Below 100 % the net income split follows the
 * walk (AUDIT-11, D1160, FA13-7).
 */
const sampleClaims =
  "Claims allowed for this result: Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet: `incomeShare` against `costMethodIncome` and `dividendShare`, giving `adjustedInvestment`. Then walk through the `entries` in order: the investment against the subsidiary's equity (`subsidiaryEndingEquity`, `nciEnding`); the investment income against the distributions (`nciIncome`); the intra-group sale eliminated in full; the `unrealizedProfit` left in inventory, which the parent bears in full on a downstream sale. Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`; 少数股东的数由总额减母公司份额得到 (each non-controlling figure is the total less the parent's share). Say nothing of any other entry.";

/** §2.1 `consolidationElimination` row: the inputs and FA-13's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "consolidationElimination")} ${sampleClaims}`,
  context: {
    scope: "consolidationElimination",
    teaching: true,
    language: "zh",
    inputs: fa13.inputs,
    result: fa13.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: consolidationElimination sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "少数股东权益怎么来？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["1000000.00", "2200000.00", "4380000.00", "4080000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("少数股东权益怎么来？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("少数股东权益怎么来？"));
    const sent = adapter.calls[0]?.context;
    expect(Object.keys(sent ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa13.expected),
    );
  }, 60_000);

it("consolidationElimination refuses case 6 with a 200 listing both rules, without the AI", async () => {
  const { target, adapter } = await start();
  const response = await target.send("interpret", body(fa13Refusals.twoRules.inputs));
  expect(response.status).toBe(200);
  expect(await response.json()).toStrictEqual({
    status: "invalid",
    issues: [
      { path: [], code: "intra_sale_at_loss" },
      { path: [], code: "negative_subsidiary_equity" },
    ],
  });
  expect(adapter.calls).toEqual([]);
});

it("consolidationElimination rejects a sent result and extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { unsoldPercent: _left, ...missing } = fa13.inputs;
  const bodies = [
    body(fa13.inputs, {}, { result: fa13.expected }),
    withField({ result: fa13.expected }),
    withField({ note: "x" }),
    body(missing),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
it.each([
  ["cost lower bound", { cost: "0.01" }, { cost: "0.00" }],
  ["cost upper bound", { cost: MAX }, { cost: PAST }],
  ["ownership lower bound", { ownershipPercent: "50.01" }, { ownershipPercent: "50.00" }],
  ["ownership upper bound", { ownershipPercent: "100.00" }, { ownershipPercent: "100.01" }],
  ["opening equity ≥ 0", { subsidiaryOpeningEquity: "0" }, { subsidiaryOpeningEquity: "-0.01" }],
  [
    "opening equity upper bound",
    { subsidiaryOpeningEquity: MAX },
    { subsidiaryOpeningEquity: PAST },
  ],
  [
    "net income lower bound",
    { subsidiaryNetIncome: `-${MAX}` },
    { subsidiaryNetIncome: `-${PAST}` },
  ],
  ["net income upper bound", { subsidiaryNetIncome: MAX }, { subsidiaryNetIncome: PAST }],
  ["dividends ≥ 0", { subsidiaryDividends: "0" }, { subsidiaryDividends: "-0.01" }],
  ["dividends upper bound", { subsidiaryDividends: MAX }, { subsidiaryDividends: PAST }],
  ["parent income lower bound", { parentOwnIncome: `-${MAX}` }, { parentOwnIncome: `-${PAST}` }],
  ["parent income upper bound", { parentOwnIncome: MAX }, { parentOwnIncome: PAST }],
  ["intra sales ≥ 0", { intraSales: "0" }, { intraSales: "-0.01" }],
  ["intra sales upper bound", { intraSales: MAX }, { intraSales: PAST }],
  ["intra cost ≥ 0", { intraCost: "0" }, { intraCost: "-0.01" }],
  ["intra cost upper bound", { intraCost: MAX }, { intraCost: PAST }],
  ["unsold lower bound", { unsoldPercent: "0.00" }, { unsoldPercent: "-0.01" }],
  ["unsold upper bound", { unsoldPercent: "100.00" }, { unsoldPercent: "100.01" }],
  ["amount places", { cost: "9000000.25" }, { cost: "9000000.255" }],
])("consolidationElimination %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  // N passes the schema; it may still meet a whole-set rule (a 200 `invalid`).
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
