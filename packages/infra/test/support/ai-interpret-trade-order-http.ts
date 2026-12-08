import { randomUUID } from "node:crypto";
import type { AiInterpretContext, InterpretClock } from "@erp/core/application";
import { TradeMasterService } from "@erp/core/application";
import type { TradeOrderCommand, TradeWrite } from "@erp/core/domain";
import Database from "better-sqlite3";
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "./ai-intent.ts";
import { seedTrade, tradeBody, tradeCompany } from "./ai-interpret-trade.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { configWindow, invoice, line, order } from "./trade-ledger.ts";

// AI-16 (D1008) HTTP test harness: company AI (CNY, scale 2) with the trade masters, plus a customer,
// a product and a 6% tax code whose codes and names are unique markers that must never be sent.
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
export const markers = {
  party: "ZQPARTY7",
  partyName: "Zephyr Quokka Trading Holdings 甲乙丙",
  product: "ZQPROD9",
  productName: "Quillwort Consulting Hours 丁戊",
  taxCode: "ZQTAX3",
  external: "EXT-ZQ-INV-4417",
};
export const SALES = "SO-ZQ-7781";
export const PURCHASE = "PO-ZQ-5523";

const masters = (company: string): TradeWrite[] =>
  [
    {
      kind: "taxCode",
      code: markers.taxCode,
      data: {
        ...configWindow,
        mode: "ordinary",
        deductiblePercent: "100",
        inputAccount: "1400",
        outputAccount: "2200",
        rates: [{ id: "S6", from: "2026-01-01", to: "2026-12-31", ratePercent: "6" }],
      },
    },
    {
      kind: "tradeParty",
      code: markers.party,
      data: {
        ...configWindow,
        name: markers.partyName,
        role: "customer",
        apProfile: null,
        arProfile: "REC",
        terms: "N30",
        allowedTaxCodes: [markers.taxCode],
        defaultDimensions: {},
      },
    },
    {
      kind: "tradeProduct",
      code: markers.product,
      data: {
        ...configWindow,
        name: markers.productName,
        type: "service",
        expenseAccount: null,
        revenueAccount: "4000",
        allowedTaxCodes: [markers.taxCode],
        defaultDimensions: {},
      },
    },
  ].map((write) => ({ ...write, company, active: true, expectedRevision: 0 }) as TradeWrite);

/** A sales order of the marker party, product and tax code: `[lineId, quantity, unitPrice]`. */
export const salesOrder = (orderId: string, lines: [string, string, string][]) =>
  order({
    company: tradeCompany,
    orderId,
    side: "AR",
    party: markers.party,
    orderDate: "2026-01-10",
    lines: lines.map(([lineId, quantity, unitPrice]) => ({
      lineId,
      product: markers.product,
      taxCode: markers.taxCode,
      quantity,
      unitPrice,
      discountPercent: "0",
      taxableCharge: "0",
    })),
  });

/** The default two-line purchase order (RENT 10 × 10.00, WAGE 4 × 25.00) of company AI. */
export const purchaseOrder = () =>
  order({ company: tradeCompany, orderId: PURCHASE, orderDate: "2026-01-10" });

const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};

/** Posting invoices on order lines and credit notes on invoice line L1, all in 2026-02. */
function orderSteps(fixture: Fixture, post: Awaited<ReturnType<typeof seedTrade>>) {
  const dated = { accountingDate: "2026-02-05", documentDate: "2026-02-05", taxDate: "2026-02-05" };
  async function invoiceLine(placed: TradeOrderCommand, lineId: string, quantity: string) {
    const ordered = placed.lines.find((entry) => entry.lineId === lineId);
    if (!ordered) throw new Error(lineId);
    const { product, taxCode, unitPrice } = ordered;
    return post(
      invoice({
        company: tradeCompany,
        side: placed.side,
        party: placed.party,
        externalInvoice: `${markers.external}-${randomUUID().slice(0, 4)}`,
        orderId: placed.orderId,
        ...dated,
        lines: [line({ product, taxCode, quantity, unitPrice, orderLineId: lineId })],
      }),
    );
  }
  async function credit(invoiceId: string, quantity: string) {
    const items = await fixture.tradeDocs.openItems(tradeCompany, { limit: 500 });
    const item = items.items.find((entry) => entry.itemId === invoiceId);
    if (!item) throw new Error(invoiceId);
    const command = {
      company: tradeCompany,
      actionId: randomUUID(),
      ...dated,
      accountingDate: "2026-02-08",
      kind: "credit" as const,
      invoiceId,
      revision: item.revision,
      lines: [{ sourceLineId: "L1", quantity }],
    };
    const preview = await fixture.tradeDocs.previewAction(command);
    await fixture.tradeDocs.confirmAction({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
  }
  const place = (command: TradeOrderCommand) => fixture.tradeDocs.createOrder(command);
  return { place, invoiceLine, credit };
}

/** Registers the file's cleanup and returns `start(mode)`: company AI with the marker masters. */
export function tradeOrderInterpretHarness() {
  let fixture: Fixture | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(mode: keyof typeof modes = "demo", clock?: InterpretClock) {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider, clock);
    const post = await seedTrade(fixture);
    const trade = new TradeMasterService(fixture.store);
    for (const write of masters(tradeCompany)) await trade.save(write);
    return { target: fixture, adapter, ...orderSteps(fixture, post) };
  };
}

/** The interpret request for one order; `scope` adds to or replaces the tradeOrder scope. */
export const orderBody = (orderId: string, scope: object = {}, overrides: object = {}) =>
  tradeBody({ kind: "tradeOrder", orderId, ...scope }, overrides);

export const sentOrder = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "tradeOrder" }>;

/** Every stored id, number, hash and timestamp of the orders, invoices and credit notes. */
export function storedSecrets(filename: string): string[] {
  const db = new Database(filename, { readonly: true });
  try {
    const rows = [
      "SELECT order_id, command_hash, recorded_at FROM trade_orders",
      "SELECT line_id FROM trade_order_lines",
      "SELECT document_id, external_no, command_hash FROM trade_documents",
      "SELECT item_id, external_no FROM trade_item_sources",
      "SELECT credit_id, invoice_id FROM trade_credit_lines",
    ].flatMap((sql) => db.prepare(sql).raw().all().flat());
    return [...new Set(rows)].filter(
      (value): value is string => typeof value === "string" && value.length > 2,
    );
  } finally {
    db.close();
  }
}
