import { afterEach, beforeEach, expect, it } from "vitest";
import { tradeOrderPreviewSchema } from "@erp/core/contracts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  writesBetween,
} from "../support/company-db-snapshot.ts";
import {
  askIntent,
  intentBody,
  intentFixture,
  postJson,
  recordingPort,
  type AiCall,
  type IntentFixture,
} from "../support/ai-intent.ts";
import { d865Order, d865Quote, seedD865, upperUuidV4 } from "../support/ai-intent-trade.ts";

// AI-07 AC1/AC2/AC6 (D865): order and quote candidates over the demo adapter, against the
// hand-computed fixture. The constants below are written by hand, never derived from a preview.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: IntentFixture | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
});

async function seeded() {
  const recorded = recordingPort(new DemoAiAdapter());
  const target = await intentFixture(recorded.port, "demo", false);
  fixture = target;
  await seedD865(target);
  return { target, calls: recorded.calls };
}

const account = (code: string, name: string, reportGroup: string, normalSide: string) => ({
  code,
  name,
  reportGroup,
  normalSide,
});
/** Hand-written from the §2.1 AI-02 row: the payload is the same for every intent kind (AC1). */
const context = {
  company: { code: "AI", name: "Synthetic", currency: "CNY", scale: 2 },
  period: { month: "2026-01", date: "2026-01-01" },
  parties: [
    { code: "C", name: "Customer C", sides: ["AR"] },
    { code: "S", name: "Supplier S", sides: ["AP"] },
  ],
  products: [{ code: "P", name: "Product P", type: "stock", sides: ["AP", "AR"], taxCode: "V13" }],
  taxCodes: [{ code: "V13", ratePercent: "13" }],
  currencies: ["CNY"],
  accounts: [
    account("1000", "现金 / Cash", "cash", "DEBIT"),
    account("1200", "预付费用 / Prepayments", "prepayments", "DEBIT"),
    account("2000", "应计负债 / Accrued liabilities", "otherLiabilities", "CREDIT"),
    account("3000", "投入资本 / Contributed capital", "capital", "CREDIT"),
    account("3100", "留存收益 / Retained earnings", "retainedEarnings", "CREDIT"),
    account("4000", "服务收入 / Service revenue", "sales", "CREDIT"),
    account("5000", "租金费用 / Rent expense", "operatingExpense", "DEBIT"),
    account("5100", "工资费用 / Wages expense", "operatingExpense", "DEBIT"),
  ],
  dimensions: [],
} as unknown as AiCall["context"];

const cases = {
  order: {
    prompt: "下一张采购订单",
    target: { page: "tradeOrders", side: "AP" },
    previewOnly: ["orderId"],
    command: d865Order,
    // P × 10 at 20.00, V13: net 200.00, tax 26.00, gross 226.00 (minor units).
    amounts: { net: 20000, tax: 2600, gross: 22600 },
    path: "/api/v1/trade/orders/preview",
  },
  quote: {
    prompt: "给客户报价",
    target: { page: "tradeQuotes" },
    previewOnly: ["quoteId"],
    command: d865Quote,
    // P × 5 at 30.00, V13: net 150.00, tax 19.50, gross 169.50; valid until 2026-01-01 + 30 days.
    amounts: { net: 15000, tax: 1950, gross: 16950 },
    path: "/api/v1/trade/quotes/preview",
  },
} as const;

it.each(["order", "quote"] as const)(
  "%s: the hand-computed candidate, its preview equals a direct preview, and no write (AC1/AC2/AC6)",
  async (kind) => {
    const { target, calls } = await seeded();
    const expected = cases[kind];
    const a = snapshotCompanyDb(target.filename);
    const result = await askIntent(target, intentBody(expected.prompt));
    const again = await askIntent(target, intentBody(expected.prompt));
    expect(writesBetween(a, snapshotCompanyDb(target.filename)), "the intent wrote").toEqual({
      contentChanged: false,
      connectionsWithChanges: 0,
    });
    expect(calls.map((call) => call.context)).toEqual([context, context]);

    if (result.status !== "candidate" || result.kind !== kind)
      throw new Error(JSON.stringify(result));
    if (again.status !== "candidate" || again.kind !== kind) throw new Error(JSON.stringify(again));
    const id =
      "orderId" in result.previewCommand
        ? result.previewCommand.orderId
        : result.previewCommand.quoteId;
    const second =
      "orderId" in again.previewCommand
        ? again.previewCommand.orderId
        : again.previewCommand.quoteId;
    expect(id).toMatch(upperUuidV4);
    expect(second).toMatch(upperUuidV4);
    expect(second).not.toBe(id);
    expect(result.target).toEqual(expected.target);
    expect(result.previewOnly).toEqual(expected.previewOnly);
    expect(result.previewCommand).toEqual(expected.command(id));
    expect(result.preview).toMatchObject(expected.amounts);
    expect(result.preview.lines).toEqual([{ lineId: "L1", lineNo: 1, ...expected.amounts }]);

    const direct = await postJson(target, expected.path, result.previewCommand);
    expect(direct.status).toBe(200);
    expect(tradeOrderPreviewSchema.parse(await direct.json())).toEqual(result.preview);
  },
  60_000,
);

it("orders and quotes in English take the same scripts (AC2)", async () => {
  const { target } = await seeded();
  for (const [prompt, kind] of [
    ["Raise a purchase order", "order"],
    ["Send the customer a quote", "quote"],
  ] as const) {
    const result = await askIntent(target, intentBody(prompt));
    expect(result).toMatchObject({ status: "candidate", kind, preview: cases[kind].amounts });
  }
}, 60_000);
