import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { aiIntentRedirects } from "@erp/core/contracts/ai-intent";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { askIntent, intentBody, postJson, recordingPort } from "../support/ai-intent.ts";
import {
  postIntentInvoice,
  settlementIntentFixture,
  settlementSpies,
  type SettlementIntentFixture,
} from "../support/ai-intent-settlement.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-13 AC1/AC2/AC5/AC7 (D906, D908): the model sees no open item, the server allocates the
// hand-checked items, the candidate previews like the settlement page, and nothing is written.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: SettlementIntentFixture | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
  vi.restoreAllMocks();
});

async function demo() {
  const recorded = recordingPort(new DemoAiAdapter());
  fixture = await settlementIntentFixture(recorded.port, "demo");
  return { target: fixture, calls: recorded.calls };
}
async function candidate(target: SettlementIntentFixture, prompt: string) {
  const result = await askIntent(target, intentBody(prompt));
  if (result.status !== "candidate" || result.kind !== "settlement")
    throw new Error(JSON.stringify(result));
  return result;
}
const rows = (result: Awaited<ReturnType<typeof candidate>>) =>
  result.lines.map(({ externalNo, gross, partial }) => [externalNo, gross, partial]);

it("AC1 sends the model the same payload with or without open items", async () => {
  const { target, calls } = await demo();
  const prompt = "收到客户 C 货款 2,000";
  await askIntent(target, intentBody(prompt));
  await postIntentInvoice(target, { side: "AR", party: "C", date: "2026-01-15", net: "100.00" });
  await askIntent(target, intentBody(prompt));
  expect(calls).toHaveLength(2);
  expect(calls[1]).toEqual(calls[0]);
  expect(JSON.stringify(calls[0])).not.toMatch(/INV-|1130|remaining|itemId/u);
}, 60_000);

it("AC2 settles first due first, the last in part, and names documents in their order", async () => {
  const { target } = await demo();
  const receipt = await candidate(target, "收到客户 C 货款 2,000");
  expect(rows(receipt)).toEqual([
    ["INV-1", "1130.00", false],
    ["INV-2", "870.00", true],
  ]);
  expect(receipt).toMatchObject({
    target: { page: "tradeSettlements" },
    previewOnly: ["paymentId"],
    amount: "2000.00",
    command: { side: "AR", party: "C", currency: "CNY", accountingDate: "2026-01-31" },
  });
  expect(receipt.command).not.toHaveProperty("paymentId");
  expect(receipt.command.items).toEqual([
    {
      itemId: target.items.inv1,
      revision: expect.any(Number),
      gross: 113_000,
      takeDiscount: false,
    },
    { itemId: target.items.inv2, revision: expect.any(Number), gross: 87_000, takeDiscount: false },
  ]);
  const named = await candidate(target, "Received 1000 from customer C for INV-3 and INV-1");
  expect(rows(named)).toEqual([
    ["INV-3", "565.00", false],
    ["INV-1", "435.00", true],
  ]);
  expect(named.lines[0]?.dueDate).toBe("2026-02-05");
}, 60_000);

// D908: only the business fields are compared; the three payment-bound fields follow the new id.
it("AC2 previews like the settlement page once the page gives it a new payment id", async () => {
  const { target } = await demo();
  const result = await candidate(target, "收到客户 C 货款 2,000");
  const paymentId = randomUUID();
  const response = await postJson(target, "/api/v1/trade/settlements/preview", {
    ...result.command,
    paymentId,
  });
  expect(response.status).toBe(200);
  const direct = await response.json();
  const business = (preview: typeof direct) => {
    const { fingerprint: _f, journal, ...rest } = structuredClone(preview);
    const { draftId: _d, sourceRef: _s, ...lines } = journal;
    return { ...rest, journal: lines };
  };
  expect(business(direct)).toEqual(business(result.preview));
  expect(direct.journal.draftId).toBe(paymentId);
  expect(direct.journal.sourceRef).toBe(`TRADE-PAY:${paymentId}`);
  expect(direct.fingerprint).not.toBe(result.preview.fingerprint);
}, 60_000);

it("AC3 keeps a demo amount's sign: a negative or zero amount is invalid with no read", async () => {
  const spies = settlementSpies();
  const { target } = await demo();
  spies.reset();
  for (const prompt of ["收到客户 C 货款 -1", "Received -1 from customer C", "收到客户 C 货款 0"])
    expect(await askIntent(target, intentBody(prompt)), prompt).toMatchObject({
      status: "invalid",
      kind: "settlement",
      issues: [{ path: ["amount"] }],
    });
  expect(spies.reads).not.toHaveBeenCalled();
  expect(spies.previews).not.toHaveBeenCalled();
  // Positive control: the same prompt with a positive amount reads and previews.
  expect(rows(await candidate(target, "Received 1 from customer C"))).toEqual([
    ["INV-1", "1.00", true],
  ]);
  expect(spies.reads).toHaveBeenCalled();
  expect(spies.previews).toHaveBeenCalled();
}, 60_000);
it("AC5 redirects saving, posting or reversing a settlement with no read", async () => {
  const spies = settlementSpies();
  const { target } = await demo();
  spies.reset();
  for (const [prompt, language] of [
    ["冲销这笔收款", "zh"],
    ["保存核销", "zh"],
    ["冲销核销", "zh"],
    ["冲销核销：收到客户 C 货款 500", "zh"],
    ["撤销核销 INV-1 收款 500", "zh"],
    ["Reverse this receipt", "en"],
    ["Save the settlement", "en"],
    ["Reverse the settlement", "en"],
    ["Reverse the settlement: received 500 from customer C", "en"],
    ["保存这笔收款 500", "zh"],
    ["过账这笔付款 500", "zh"],
    ["Post this receipt for 500", "en"],
    ["Save this payment for 500", "en"],
  ] as const)
    expect(await askIntent(target, intentBody(prompt)), prompt).toEqual({
      status: "unsupported",
      reason: aiIntentRedirects[language].settlementWorkflow,
    });
  expect(spies.reads).not.toHaveBeenCalled();
  expect(spies.previews).not.toHaveBeenCalled();
}, 60_000);

it("AC7 writes nothing for a candidate, an invalid result or a redirect", async () => {
  const { target } = await demo();
  await expectNoWritesTo(target.filename, async () => {
    for (const prompt of ["收到客户 C 货款 2,000", "收到客户 C 货款 9,999", "保存核销"])
      await askIntent(target, intentBody(prompt));
  });
}, 60_000);
