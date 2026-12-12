import { interpretInstruction } from "@erp/core/application";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S48 `deferredTax` (FAMA-28, D1025): only the inputs are sent; the server recomputes the deferred
// tax and the journal. A field's N+1, a row count outside 1–5, an unknown item, a sent result or
// any extra key is a 400; a repeated item and a tax loss are the result's 200 `invalid` (D912).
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
const body = (inputs: object = fa11.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "deferredTax", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa11.inputs, ...change });
const [firstRow] = fa11.inputs.items;
const withFirstRow = (change: object) =>
  body({ ...fa11.inputs, items: [{ ...firstRow, ...change }, ...fa11.inputs.items.slice(1)] });
const rows = (count: number) =>
  ["receivable", "inventory", "fixedAsset", "tradingFinancialAsset", "provision", "receivable"]
    .slice(0, count)
    .map((item) => ({ ...firstRow, item }));

/** The claims the sample allows (AUDIT-05, D1152; FA11-SIGN, D1172): a deferred tax benefit. */
const sampleClaims =
  "Claims allowed for this result: The `incomeTaxExpense` is below the `currentTax`. The `deferredTaxAsset` total rose by 27500.00 and the `deferredTaxLiability` total rose by 25000.00; say each direction in words with the unsigned amount, do not compare the signed movements, and do not say that no item moved.";

/** §2.1 `deferredTax` row: the inputs and FA-11's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "deferredTax")} ${sampleClaims}`,
  context: {
    scope: "deferredTax",
    teaching: true,
    language: "zh",
    inputs: fa11.inputs,
    result: fa11.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: deferredTax sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "为何费用小于应交？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["1020000.00", "255000.00", "-2500.00", "252500.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何费用小于应交？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为何费用小于应交？"));
    const sent = adapter.calls[0]?.context;
    expect(Object.keys(sent ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa11.expected),
    );
  }, 60_000);

it("deferredTax refuses a tax loss and a repeated item with a 200 invalid, without the AI", async () => {
  const { target, adapter } = await start();
  const loss = await target.send("interpret", body(fa11Contrasts.taxLoss.inputs));
  expect(loss.status).toBe(200);
  expect(await loss.json()).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "tax_loss" }],
  });
  const twice = await target.send("interpret", withField({ items: [firstRow, firstRow] }));
  expect(twice.status).toBe(200);
  expect(await twice.json()).toEqual({
    status: "invalid",
    issues: [{ path: ["items", "1", "item"], code: "duplicate_item" }],
  });
  expect(adapter.calls).toEqual([]);
});

it("deferredTax rejects a sent result, extra or missing keys, 0 or 6 rows and an unknown item", async () => {
  const { target, adapter } = await start();
  const { exemptIncome: _left, ...missing } = fa11.inputs;
  const bodies = [
    body(fa11.inputs, {}, { result: fa11.expected }),
    withField({ result: fa11.expected }),
    withField({ note: "x" }),
    body(missing),
    withFirstRow({ note: "x" }),
    withField({ items: [] }),
    withField({ items: rows(6) }),
    withFirstRow({ item: "goodwill" }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
it.each([
  ["tax rate lower bound", withField({ taxRate: "0.01" }), withField({ taxRate: "0" })],
  ["tax rate upper bound", withField({ taxRate: "50.00" }), withField({ taxRate: "50.01" })],
  [
    "profit upper bound",
    withField({ accountingProfit: MAX }),
    withField({ accountingProfit: PAST }),
  ],
  [
    "profit lower bound",
    withField({ accountingProfit: `-${MAX}` }),
    withField({ accountingProfit: `-${PAST}` }),
  ],
  [
    "non-deductible ≥ 0",
    withField({ nonDeductibleExpenses: "0" }),
    withField({ nonDeductibleExpenses: "-0.01" }),
  ],
  [
    "exempt income upper bound",
    withField({ exemptIncome: MAX }),
    withField({ exemptIncome: PAST }),
  ],
  [
    "row amount ≥ 0",
    withFirstRow({ openingCarrying: "0" }),
    withFirstRow({ openingCarrying: "-0.01" }),
  ],
  [
    "row amount upper bound",
    withFirstRow({ closingTaxBase: MAX }),
    withFirstRow({ closingTaxBase: PAST }),
  ],
  [
    "amount places",
    withField({ accountingProfit: "1000000.25" }),
    withField({ accountingProfit: "1000000.255" }),
  ],
  ["rows", withField({ items: rows(5) }), withField({ items: rows(6) })],
])("deferredTax %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  expect((await target.send("interpret", past)).status).toBe(400);
});
