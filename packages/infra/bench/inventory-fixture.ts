import assert from "node:assert/strict";
import Database from "better-sqlite3";
import {
  JournalService,
  type JournalTools,
  MasterDataService,
  TradeDocumentService,
  TradeMasterService,
} from "@erp/core/application";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import {
  INVENTORY_ACCOUNT,
  type InventoryAnchors,
  inventoryLoad,
  type MovementAnchor,
  movementPlan,
  type PlannedStep,
  type ProductExpectation,
  productCode,
  writeInventoryHistory,
} from "./inventory-history.ts";
import { generateTradeFixture, partyCode, siteCode } from "./trade-fixture.ts";

/**
 * A fixed version-4 uuid per number (no randomUUID, R4). The `80000000` prefix keeps these apart
 * from the ledger's journal ids (`00000000-…`) and the trade fixture's ids.
 */
export const fixedId = (n: number) => `80000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const COGS_ACCOUNT = "5100";
const ANCHOR_DAY = "2026-01-01";
const ANCHOR_IDS = { receipts: 1, issues: 2 } as const;
const IDEMPOTENCY_OFFSET = 500_000;
const SEED_ID_OFFSET = 600_000;
/** Recorded/posted time for every seeded row; the measured production process keeps its real clock. */
const SEED_CLOCK = "2026-01-01T00:00:00.000Z";
const seedNow = () => SEED_CLOCK;

/** Production journal tools with the seed's fixed clock and sequential fixed ids. */
function seedTools(): JournalTools {
  let next = SEED_ID_OFFSET;
  return { ...journalTools, now: seedNow, id: () => fixedId(++next) };
}
const window = { from: "2025-01-01", to: "2026-12-31" };
const lineDimensions = { DEPT: "A", COST: "A", SITE: siteCode(0) };

async function saveInventoryMasters(master: MasterDataService, trade: TradeMasterService) {
  await master.saveAccount(
    "DEFAULT",
    {
      code: INVENTORY_ACCOUNT,
      name: `Synthetic inventory ${INVENTORY_ACCOUNT}`,
      category: "ASSET",
      reportGroup: "inventory",
      controlModule: "INVENTORY",
      purpose: "control",
      normalSide: "DEBIT",
      contraOf: null,
      active: true,
      manualAllowed: false,
    },
    0,
  );
  // The first stock product goes through the service; the rest are SQL copies of it.
  await trade.save({
    company: "DEFAULT",
    active: true,
    expectedRevision: 0,
    kind: "tradeProduct",
    code: productCode(0),
    data: {
      ...window,
      name: productCode(0),
      type: "stock",
      expenseAccount: null,
      revenueAccount: "4000",
      inventoryAccount: INVENTORY_ACCOUNT,
      cogsAccount: COGS_ACCOUNT,
      allowedTaxCodes: ["VAT"],
      defaultDimensions: {},
    },
  });
}

/** A one-line invoice the synthetic movements reference (their FK needs a real document line). */
function anchorInvoice(side: "AP" | "AR"): TradeInvoiceCommand {
  const n = side === "AP" ? ANCHOR_IDS.receipts : ANCHOR_IDS.issues;
  return {
    company: "DEFAULT",
    documentId: fixedId(n),
    side,
    party: partyCode(side === "AP" ? 0 : 1),
    externalInvoice: `INV08-ANCHOR-${side}`,
    currency: "CNY",
    accountingDate: ANCHOR_DAY,
    documentDate: ANCHOR_DAY,
    taxDate: ANCHOR_DAY,
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: [
      {
        lineId: "L1",
        product: side,
        taxCode: "VAT",
        quantity: "1",
        unitPrice: "100.00",
        discountPercent: "0",
        taxableCharge: "0",
        orderLineId: null,
        dimensions: lineDimensions,
      },
    ],
  };
}

async function postAnchor(service: TradeDocumentService, side: "AP" | "AR") {
  const command = anchorInvoice(side);
  const preview = await service.preview(command);
  const receipt = await service.confirm({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: fixedId(IDEMPOTENCY_OFFSET + (side === "AP" ? 1 : 2)),
    confirmation: "POST",
  });
  const anchor: MovementAnchor = {
    documentId: command.documentId,
    lineId: command.lines[0].lineId,
    journalId: receipt.journalIds[0],
  };
  return anchor;
}

async function seedThroughServices(filename: string): Promise<InventoryAnchors> {
  const store = createMasterDataStore({ filename });
  try {
    await saveInventoryMasters(
      new MasterDataService(store, seedNow),
      new TradeMasterService(store, seedNow),
    );
    const tools = seedTools();
    const service = new TradeDocumentService(store, new JournalService(store, tools), tools);
    return { receipts: await postAnchor(service, "AP"), issues: await postAnchor(service, "AR") };
  } finally {
    await store.close();
  }
}

function cloneStockProducts(db: Database.Database) {
  const product = db.prepare(`INSERT INTO trade_products
    SELECT company_id,?,?,active,revision,valid_from,valid_to,type,expense_account,revenue_account,
      allowed_tax_codes,default_dimensions,inventory_account,cogs_account
    FROM trade_products WHERE company_id='DEFAULT' AND code=?`);
  const history = db.prepare(`INSERT INTO trade_config_history
    SELECT company_id,kind,?,revision,recorded_at,actor,json_set(snapshot,'$.code',?,'$.data.name',?)
    FROM trade_config_history WHERE kind='tradeProduct' AND config_key=?`);
  const template = productCode(0);
  for (let index = 1; index < inventoryLoad.products; index++) {
    const code = productCode(index);
    product.run(code, code, template);
    history.run(code, code, code, template);
  }
}

/** Exact row counts the plan implies, plus the database's own integrity checks. */
export function assertInventoryFixture(
  filename: string,
  anchors: InventoryAnchors,
  expected: readonly ProductExpectation[],
) {
  const plan = movementPlan();
  const db = new Database(filename, { readonly: true });
  try {
    const shape = db
      .prepare(`SELECT
        (SELECT count(*) FROM trade_products WHERE type='stock') products,
        (SELECT count(*) FROM inventory_movements) movements,
        (SELECT count(*) FROM inventory_movements WHERE kind='receipt') receipts,
        (SELECT count(*) FROM inventory_movements WHERE kind='issue') issues,
        (SELECT count(*) FROM inventory_movements WHERE kind='receipt_reversal') receiptReversals,
        (SELECT count(*) FROM inventory_movements WHERE kind='issue_reversal') issueReversals,
        (SELECT count(*) FROM inventory_layers WHERE remaining_quantity_micros>0) openLayers,
        (SELECT sum(remaining_cost_minor) FROM inventory_layers) remainingValue,
        (SELECT count(*) FROM trade_config_history
          WHERE config_key LIKE 'SKU%' AND recorded_at<>@clock) productsOffClock,
        (SELECT count(*) FROM journal_entries
          WHERE id IN (@receipts,@issues) AND posted_at<>@clock) anchorsOffClock`)
      .get({
        clock: SEED_CLOCK,
        receipts: anchors.receipts.journalId,
        issues: anchors.issues.journalId,
      }) as Record<string, number>;
    const count = (kind: PlannedStep["kind"]) =>
      plan.filter((step) => step.kind === kind).length * inventoryLoad.products;
    assert.equal(shape.products, inventoryLoad.products);
    assert.equal(shape.movements, inventoryLoad.products * inventoryLoad.movementsPerProduct);
    assert.equal(shape.receipts, count("receipt"));
    assert.equal(shape.issues, count("issue"));
    assert.equal(shape.receiptReversals, count("receipt_reversal"));
    assert.equal(shape.issueReversals, count("issue_reversal"));
    assert.equal(shape.openLayers, inventoryLoad.products * inventoryLoad.openLayersPerProduct);
    assert.equal(shape.remainingValue, subledgerMinor(expected));
    assert.equal(shape.productsOffClock, 0);
    assert.equal(shape.anchorsOffClock, 0);
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    assert.equal(db.pragma("quick_check", { simple: true }), "ok");
    return shape;
  } finally {
    db.close();
  }
}

/** Every movement is dated before any reconciliation cutoff the bench uses. */
export const subledgerMinor = (expected: readonly ProductExpectation[]) =>
  expected.reduce((total, product) => total + product.current.valueMinor, 0);

export async function generateInventoryFixture(filename: string) {
  const trade = await generateTradeFixture(filename);
  console.info("INV-08: adding the inventory account, stock products and anchor invoices");
  const anchors = await seedThroughServices(filename);
  console.info("INV-08: writing the deterministic inventory movement history");
  const db = new Database(filename);
  let expected: readonly ProductExpectation[];
  try {
    db.pragma("foreign_keys = ON");
    db.transaction(() => cloneStockProducts(db))();
    expected = writeInventoryHistory(db, anchors);
    db.exec("ANALYZE");
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
  return {
    seed: "inv-08-inventory-v1",
    trade,
    load: inventoryLoad,
    anchors,
    shape: assertInventoryFixture(filename, anchors, expected),
    expected,
    note: "Synthetic capacity projection: inventory movements, layers and consumptions are written directly (triggers and foreign keys on) and reference two posted anchor invoices; they carry no GL lines, so the inventory account's trade difference equals minus its subledger. Measured invoices use normal production posting.",
  };
}
