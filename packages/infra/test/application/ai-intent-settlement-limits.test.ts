import { randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import type { AiPort } from "@erp/core/application";
import type { TradeWrite } from "@erp/core/domain";
import { askIntent, intentBody, postJson } from "../support/ai-intent.ts";
import {
  enableCurrencies,
  postIntentInvoice,
  settlementIntentFixture,
  settlementSpies,
  withdrawRates,
  type SettlementIntentFixture,
} from "../support/ai-intent-settlement.ts";
import { cloneItems } from "../support/ai-settlement.ts";
import { configBase, configWindow } from "../support/trade-ledger.ts";

// AI-13 AC3 (read limit, D906) and AC4: 50 items are used, the 51st is never silently dropped,
// and the settlement preview's own rejections reach the result with the direct preview's codes.
let fixture: SettlementIntentFixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  vi.restoreAllMocks();
});

async function scripted() {
  let reply: object = {};
  const port: AiPort = { complete: async () => JSON.stringify(reply) };
  const spies = settlementSpies();
  const target = await settlementIntentFixture(port, "copilot");
  fixture = target;
  const ask = async (amount: string, changes: object = {}, month = "2026-01") => {
    reply = { kind: "settlement", side: "AR", party: "C", amount, ...changes };
    spies.reset();
    return askIntent(target, { ...intentBody("收款"), month });
  };
  return { target, spies, ask };
}
const lineCount = (result: Awaited<ReturnType<typeof askIntent>>) =>
  result.status === "candidate" && result.kind === "settlement" ? result.lines.length : result;
const failed = (path: (string | number)[], code: string) => ({
  status: "invalid",
  kind: "settlement",
  issues: [{ path, code }],
});
/** Clones of INV-1 due 01-25, after INV-2 and before INV-3 (due 02-05). */
const cloneInv1 = (target: SettlementIntentFixture, count: number, change: object = {}) =>
  cloneItems(
    target.filename,
    target.items.inv1,
    Array(count).fill({ due_date: "2026-01-25", ...change }),
  );

it("uses up to 50 open items, and refuses (never truncates) when the 51st is needed", async () => {
  const { target, spies, ask } = await scripted();
  cloneInv1(target, 47);
  const [settled] = cloneInv1(target, 1, {
    status: "settled",
    remaining_gross_minor: 0,
    remaining_net_minor: 0,
    remaining_tax_minor: 0,
  });
  const done = await target.tradeDocs.openItems("AI", {
    side: "AR",
    party: "C",
    status: "settled",
    limit: 5,
  });
  const settledNo = done.items.find((item) => item.itemId === settled)?.externalNo;
  // 3,955.00 for INV-1..3 plus 47 × 1,130.00.
  expect(lineCount(await ask("57065.00"))).toBe(50);
  expect(spies.reads.mock.calls[0]?.[1]).toMatchObject({ limit: 51 });
  expect(await ask("1.00", { refs: [settledNo] })).toEqual(failed(["refs", 0], "ref_not_open"));

  cloneInv1(target, 1);
  // The first 50 are INV-1, INV-2 and 48 clones; INV-3 is the 51st.
  expect(lineCount(await ask("57630.00"))).toBe(50);
  expect(await ask("57630.01")).toEqual(failed(["amount"], "settlement_scope_too_large"));
  expect(spies.previews).not.toHaveBeenCalled();
  expect(await ask("1.00", { refs: ["INV-3"] })).toEqual(failed(["refs", 0], "ref_beyond_limit"));
}, 60_000);

/** The direct settlement preview's field errors, in the intent's `{path, code}` form. */
async function directIssues(
  target: SettlementIntentFixture,
  currency: string,
  itemId: string,
  date = "2026-01-31",
) {
  const { items } = await target.tradeDocs.openItems("AI", {
    side: "AR",
    party: "C",
    currency,
    status: "open",
    limit: 5,
  });
  const item = items.find((open) => open.itemId === itemId);
  const response = await postJson(target, "/api/v1/trade/settlements/preview", {
    company: "AI",
    paymentId: randomUUID(),
    side: "AR",
    party: "C",
    currency,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    items: [{ itemId, revision: item?.revision, gross: 100, takeDiscount: false }],
  });
  expect(response.status).toBeGreaterThanOrEqual(400);
  const body = (await response.json()) as { fieldErrors: { path: string; messageKey: string }[] };
  return body.fieldErrors.map((error) => ({
    path: error.path.split(".").map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
    code: error.messageKey,
  }));
}

it("keeps the direct preview's codes for a party off its side (AC4)", async () => {
  const { target, ask } = await scripted();
  const vendor: TradeWrite = {
    ...configBase,
    company: "AI",
    kind: "tradeParty",
    code: "C",
    expectedRevision: 2,
    data: {
      ...configWindow,
      role: "vendor",
      apProfile: "PAY",
      arProfile: null,
      terms: "N0",
      allowedTaxCodes: ["VAT"],
      defaultDimensions: {},
    },
  };
  await target.trade.save(vendor);
  const issues = await directIssues(target, "CNY", target.items.inv1);
  expect(issues).not.toEqual([]);
  expect(await ask("1.00")).toEqual({ status: "invalid", kind: "settlement", issues });
}, 60_000);

it("keeps the direct preview's codes for a foreign item without the day's rate (AC4)", async () => {
  const { target, ask } = await scripted();
  await enableCurrencies(target, [{ code: "USD", scale: 2, rate: "7.1" }]);
  const usd = await postIntentInvoice(target, {
    side: "AR",
    party: "C",
    date: "2026-01-12",
    net: "100.00",
    currency: "USD",
  });
  withdrawRates(target.filename, "USD");
  const issues = await directIssues(target, "USD", usd);
  expect(issues).toEqual([{ path: ["date"], code: "api.error.fx.rateMissing" }]);
  expect(await ask("1.00", { currency: "USD" })).toEqual({
    status: "invalid",
    kind: "settlement",
    issues,
  });
}, 60_000);
