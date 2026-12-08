import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import type { AiInterpretContext, InterpretClock } from "@erp/core/application";
import { tradeInvoiceDetailSchema } from "@erp/core/contracts/trade-documents";
import type { TradeActionCommand, TradeSettlementCommand } from "@erp/core/domain";
import { afterEach } from "vitest";
import { aiHttpFixture } from "./ai-http.ts";
import type { AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import { invoiceMarkers, saveMarkerMasters } from "./ai-interpret-invoice-markers.ts";
import { fixedClock, modes } from "./ai-interpret-quote-http.ts";
import { seedTrade, tradeCompany } from "./ai-interpret-trade.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { type Call, httpCall } from "./textbook-http.ts";
import { order } from "./trade-ledger.ts";

// AI-21 (D1038) HTTP test harness: company AI of aiHttpFixture with the AI-06 trade masters
// (2026-01..03 open; N30 = 30 days, 1.5 % within 7 days) on one injected clock plus the masters of
// ./ai-interpret-invoice-markers.ts. Invoices are posted, settled and adjusted through
// TradeDocumentService and read back through the read endpoint the scope must agree with.

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;

/** The interpret request for one invoice; `scope` adds to or replaces the tradeInvoice scope. */
export const invoiceBody = (documentId: string, scope: object = {}, overrides: object = {}) =>
  interpretBody({
    company: tradeCompany,
    month: "2026-03",
    scope: { kind: "tradeInvoice", documentId, ...scope },
    ...overrides,
  });

export const sentInvoiceContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "tradeInvoice" }>;

const header = (date: string) => ({
  company: tradeCompany,
  accountingDate: date,
  documentDate: date,
  taxDate: date,
});
const confirmation = () => ({ idempotencyKey: randomUUID(), confirmation: "POST" as const });

/** Registers the file's cleanup and returns `start(mode, clock)`: company AI with trade and markers. */
export function invoiceInterpretHarness() {
  let fixture: Fixture | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(
    mode: keyof typeof modes = "demo",
    clock: InterpretClock = fixedClock(),
  ) {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider, clock);
    const target = fixture;
    const post = await seedTrade(target);
    await saveMarkerMasters(target.store);
    const call = httpCall(target.base);
    return { target, adapter, call, post, ...invoiceSteps(target, call) };
  };
}

const itemColumns =
  "company_id,item_id,side,party_id,control_account,dimensions,currency,accounting_date,document_date,due_date,discount_date,gross_minor,net_minor,tax_minor,remaining_gross_minor,remaining_net_minor,remaining_tax_minor,status,revision";

/**
 * Copies invoice `documentId`'s item source and open item as `itemId` with no document behind it and marks it a
 * legacy opening item the way the M2-03b import does (D30).
 */
export function copyAsOpeningItem(filename: string, documentId: string, itemId: string) {
  const raw = new Database(filename);
  try {
    raw
      .prepare(
        `INSERT INTO trade_item_sources(company_id,item_id,kind,external_no,journal_id,original_id)
         SELECT company_id,?,kind,external_no,journal_id,original_id FROM trade_item_sources WHERE item_id=?`,
      )
      .run(itemId, documentId);
    const copied = itemColumns.replace("item_id", "?");
    raw
      .prepare(
        `INSERT INTO open_items(${itemColumns}) SELECT ${copied} FROM open_items WHERE item_id=?`,
      )
      .run(itemId, documentId);
    raw.exec(
      `INSERT INTO legacy_import_runs(id,tool,snapshot_sha,choices,migration_version,status,created_at)
       VALUES('RUN-OI','legacy.import.v2','"0"','{}',19,'reconciled','2026-01-01T00:00:00Z')`,
    );
    raw
      .prepare(
        "INSERT INTO legacy_refs VALUES('enterprise','opening_items','OI-1',?,'RUN-OI','{}')",
      )
      .run(itemId);
  } finally {
    raw.close();
  }
}

/** Reads, settles and adjusts invoices of company AI. */
function invoiceSteps(target: Fixture, call: Call) {
  const service = target.tradeDocs;
  const read = async (documentId: string) =>
    tradeInvoiceDetailSchema.parse(
      await call("GET", `/api/v1/trade/invoices/${documentId}?company=${tradeCompany}`),
    );
  const revision = async (itemId: string) => (await read(itemId)).openItem.revision;
  async function act(date: string, change: Record<string, unknown>) {
    const command = { ...header(date), actionId: randomUUID(), ...change } as TradeActionCommand;
    const { fingerprint } = await service.previewAction(command);
    return service.confirmAction({ command, fingerprint, ...confirmation() });
  }
  return {
    read,
    /** Pays `allocations` (item id → gross in minor units) in one settlement on `date`. */
    async settle(date: string, allocations: Record<string, number>, takeDiscount = false) {
      const items = [];
      for (const [itemId, gross] of Object.entries(allocations))
        items.push({ itemId, revision: await revision(itemId), gross, takeDiscount });
      const command: TradeSettlementCommand = {
        ...header(date),
        paymentId: randomUUID(),
        side: "AR",
        party: invoiceMarkers.party,
        currency: "CNY",
        items,
      };
      const { fingerprint } = await service.previewSettlement(command);
      return service.confirmSettlement({ command, fingerprint, ...confirmation() });
    },
    /** Credits `quantity` of line `sourceLineId` of `invoiceId`. */
    async credit(date: string, invoiceId: string, sourceLineId: string, quantity: string) {
      const lines = [{ sourceLineId, quantity }];
      return act(date, { kind: "credit", invoiceId, revision: await revision(invoiceId), lines });
    },
    async cancel(date: string, itemId: string) {
      const change = { itemId, revision: await revision(itemId), relatedRevision: null };
      return act(date, { kind: "cancel", ...change, reason: "Synthetic cancel" });
    },
    /** Reverses settlement `settlementId` on all the items it paid. */
    async reverse(date: string, settlementId: string, itemIds: readonly string[]) {
      const items = [];
      for (const itemId of itemIds) items.push({ itemId, revision: await revision(itemId) });
      return act(date, { kind: "reverse", settlementId, items, reason: "Synthetic reversal" });
    },
    /** Saves AR order `invoiceMarkers.order` for the marker customer: one line of 3 × 100.00. */
    async saveOrder() {
      await service.createOrder(
        order({
          company: tradeCompany,
          orderId: invoiceMarkers.order,
          side: "AR",
          party: invoiceMarkers.party,
          orderDate: "2026-01-05",
          lines: [
            {
              lineId: "OL1",
              product: invoiceMarkers.product,
              taxCode: invoiceMarkers.taxCode,
              quantity: "3",
              unitPrice: "100.00",
              discountPercent: "0",
              taxableCharge: "0",
            },
          ],
        }),
      );
    },
  };
}
