import assert from "node:assert/strict";
import Database from "better-sqlite3";
import {
  JournalService,
  type JournalTools,
  MasterDataService,
  TradeDocumentService,
  TradeMasterService,
} from "@erp/core/application";
import type {
  AccountInput,
  TradeInvoiceCommand,
  TradeInvoiceLineInput,
  TradeWrite,
} from "@erp/core/domain";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import {
  INVENTORY_ACCOUNT,
  type InventoryAnchors,
  inventoryLoad,
  MICROS_PER_UNIT,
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
/** INV-19 (D764): stocktake shortage and overage accounts of every stock product. */
export const countAccounts = Object.freeze({ shrinkage: "5400", overage: "4900" });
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

/**
 * INV-13 (§15.12): one purchase and one sale of 100 stock lines each, the invoices the S7–S9
 * return credits are written against. Their products use their own inventory account, so the
 * INV-08 history, its expectations and the S6 assertions on account 1250 are unchanged.
 */
export const returnLoad = Object.freeze({
  lines: 100,
  // 1300–1491 are the GL fixture's synthetic accounts.
  account: "1260",
  purchase: { n: 3, day: "2026-06-01", units: "20", unitPrice: "10.00" },
  sale: { n: 4, day: "2026-06-02", units: "10", unitPrice: "20.00" },
});
/** Codes sort after every `SKU…` code, so the S3/S4 first page is unchanged. */
export const returnProductCode = (index: number) => `TRET${String(index).padStart(3, "0")}`;
export const returnLineId = (index: number) => `L${index}`;

const inventoryAccountInput = (code: string): AccountInput => ({
  code,
  name: `Synthetic inventory ${code}`,
  category: "ASSET",
  reportGroup: "inventory",
  controlModule: "INVENTORY",
  purpose: "control",
  normalSide: "DEBIT",
  contraOf: null,
  active: true,
  manualAllowed: false,
});

const stockProduct = (code: string, inventoryAccount: string): TradeWrite => ({
  company: "DEFAULT",
  active: true,
  expectedRevision: 0,
  kind: "tradeProduct",
  code,
  data: {
    ...window,
    name: code,
    type: "stock",
    expenseAccount: null,
    revenueAccount: "4000",
    inventoryAccount,
    cogsAccount: COGS_ACCOUNT,
    shrinkageAccount: countAccounts.shrinkage,
    overageAccount: countAccounts.overage,
    allowedTaxCodes: ["VAT"],
    defaultDimensions: {},
  },
});

const countAccountInput = (code: string, category: "EXPENSE" | "REVENUE"): AccountInput => ({
  ...inventoryAccountInput(code),
  name: `Synthetic stocktake ${code}`,
  category,
  reportGroup: category === "EXPENSE" ? "otherExpense" : "otherRevenue",
  controlModule: null,
  purpose: "general",
  normalSide: category === "EXPENSE" ? "DEBIT" : "CREDIT",
  manualAllowed: true,
});

async function saveInventoryMasters(master: MasterDataService, trade: TradeMasterService) {
  await master.saveAccount("DEFAULT", inventoryAccountInput(INVENTORY_ACCOUNT), 0);
  await master.saveAccount("DEFAULT", countAccountInput(countAccounts.shrinkage, "EXPENSE"), 0);
  await master.saveAccount("DEFAULT", countAccountInput(countAccounts.overage, "REVENUE"), 0);
  // The first stock product goes through the service; the rest are SQL copies of it.
  await trade.save(stockProduct(productCode(0), INVENTORY_ACCOUNT));
}

const invoiceLine = (lineId: string, product: string, quantity: string, unitPrice: string) => ({
  lineId,
  product,
  taxCode: "VAT",
  quantity,
  unitPrice,
  discountPercent: "0",
  taxableCharge: "0",
  orderLineId: null,
  dimensions: lineDimensions,
});

/** Invoice `n` on `day` throughout, from the trade fixture's first supplier or customer. */
function invoiceCommand(
  side: "AP" | "AR",
  n: number,
  day: string,
  externalInvoice: string,
  lines: TradeInvoiceLineInput[],
): TradeInvoiceCommand {
  return {
    company: "DEFAULT",
    documentId: fixedId(n),
    side,
    party: partyCode(side === "AP" ? 0 : 1),
    externalInvoice,
    currency: "CNY",
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines,
  };
}

/** A one-line invoice the synthetic movements reference (their FK needs a real document line). */
function anchorInvoice(side: "AP" | "AR"): TradeInvoiceCommand {
  const n = side === "AP" ? ANCHOR_IDS.receipts : ANCHOR_IDS.issues;
  const line = invoiceLine("L1", side, "1", "100.00");
  return invoiceCommand(side, n, ANCHOR_DAY, `INV08-ANCHOR-${side}`, [line]);
}

/** Posts `command` through production preview and confirm; its idempotency key follows its id. */
async function postInvoice(service: TradeDocumentService, command: TradeInvoiceCommand) {
  const preview = await service.preview(command);
  return service.confirm({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: fixedId(IDEMPOTENCY_OFFSET + Number(command.documentId.slice(-12))),
    confirmation: "POST",
  });
}

async function postAnchor(service: TradeDocumentService, side: "AP" | "AR") {
  const command = anchorInvoice(side);
  const receipt = await postInvoice(service, command);
  const anchor: MovementAnchor = {
    documentId: command.documentId,
    lineId: command.lines[0].lineId,
    journalId: receipt.journalIds[0],
  };
  return anchor;
}

/** Opens the fixture through production services with the seed's fixed clock and ids. */
async function withSeedServices<T>(
  filename: string,
  tools: JournalTools,
  seed: (services: {
    master: MasterDataService;
    trade: TradeMasterService;
    documents: TradeDocumentService;
  }) => Promise<T>,
): Promise<T> {
  const store = createMasterDataStore({ filename });
  try {
    return await seed({
      master: new MasterDataService(store, seedNow),
      trade: new TradeMasterService(store, seedNow),
      documents: new TradeDocumentService(store, new JournalService(store, tools), tools),
    });
  } finally {
    await store.close();
  }
}

function seedThroughServices(filename: string, tools: JournalTools): Promise<InventoryAnchors> {
  return withSeedServices(filename, tools, async ({ master, trade, documents }) => {
    await saveInventoryMasters(master, trade);
    return {
      receipts: await postAnchor(documents, "AP"),
      issues: await postAnchor(documents, "AR"),
    };
  });
}

function returnInvoice(side: "AP" | "AR"): TradeInvoiceCommand {
  const { n, day, units, unitPrice } = side === "AP" ? returnLoad.purchase : returnLoad.sale;
  const lines = Array.from({ length: returnLoad.lines }, (_, index) =>
    invoiceLine(returnLineId(index), returnProductCode(index), units, unitPrice),
  );
  return invoiceCommand(side, n, day, `INV13-RETURN-${side}`, lines);
}

/** The return products, then the purchase that stocks them and the sale that issues half. */
function seedReturnInvoices(filename: string, tools: JournalTools) {
  return withSeedServices(filename, tools, async ({ master, trade, documents }) => {
    await master.saveAccount("DEFAULT", inventoryAccountInput(returnLoad.account), 0);
    for (let index = 0; index < returnLoad.lines; index++)
      await trade.save(stockProduct(returnProductCode(index), returnLoad.account));
    const posted = { purchase: "", sale: "" };
    for (const [key, side] of [
      ["purchase", "AP"],
      ["sale", "AR"],
    ] as const) {
      const receipt = await postInvoice(documents, returnInvoice(side));
      assert.equal(receipt.inventory?.lines.length, returnLoad.lines, key);
      posted[key] = receipt.documentId;
    }
    return posted;
  });
}

function cloneStockProducts(db: Database.Database) {
  const product =
    db.prepare(`INSERT INTO trade_products(company_id,code,name,active,revision,valid_from,valid_to,type,expense_account,revenue_account,allowed_tax_codes,default_dimensions,inventory_account,cogs_account,shrinkage_account,overage_account)
    SELECT company_id,?,?,active,revision,valid_from,valid_to,type,expense_account,revenue_account,
      allowed_tax_codes,default_dimensions,inventory_account,cogs_account,shrinkage_account,overage_account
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
          WHERE id IN (@receipts,@issues) AND posted_at<>@clock) anchorsOffClock,
        (SELECT count(*) FROM trade_products WHERE type='stock'
          AND (shrinkage_account IS NOT @shrinkage OR overage_account IS NOT @overage)) withoutCountAccounts,
        (SELECT count(*) FROM trade_config_history WHERE config_key LIKE 'SKU%'
          AND (snapshot->>'$.data.shrinkageAccount' IS NOT @shrinkage
            OR snapshot->>'$.data.overageAccount' IS NOT @overage)) historyWithoutCountAccounts,
        (SELECT count(*) FROM trade_products p WHERE type='stock' AND (SELECT coalesce(sum(l.remaining_quantity_micros),0)
          FROM inventory_layers l WHERE l.company_id=p.company_id AND l.product_id=p.code)<@unit) understocked`)
      .get({
        clock: SEED_CLOCK,
        receipts: anchors.receipts.journalId,
        issues: anchors.issues.journalId,
        ...countAccounts,
        unit: MICROS_PER_UNIT,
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
    // INV-19: the clones carry both stocktake accounts, and every product can count a shortage.
    assert.equal(shape.withoutCountAccounts, 0);
    assert.equal(shape.historyWithoutCountAccounts, 0);
    assert.equal(shape.understocked, 0);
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
  const tools = seedTools();
  const anchors = await seedThroughServices(filename, tools);
  console.info("INV-08: writing the deterministic inventory movement history");
  const expected = writeHistory(filename, anchors);
  const shape = assertInventoryFixture(filename, anchors, expected);
  console.info("INV-13: posting the 100-line purchase and sale the return credits use");
  const returnInvoices = await seedReturnInvoices(filename, tools);
  analyze(filename);
  return {
    seed: "inv-08-inventory-v1",
    trade,
    load: inventoryLoad,
    anchors,
    shape,
    returns: { ...returnLoad, invoices: returnInvoices },
    expected,
    note: "Synthetic capacity projection: inventory movements, layers and consumptions are written directly (triggers and foreign keys on) and reference two posted anchor invoices; they carry no GL lines, so the inventory account's trade difference equals minus its subledger. Measured invoices and the INV-13 return invoices (own products and inventory account) use normal production posting.",
  };
}

function writeHistory(filename: string, anchors: InventoryAnchors) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    db.transaction(() => cloneStockProducts(db))();
    return writeInventoryHistory(db, anchors);
  } finally {
    db.close();
  }
}

function analyze(filename: string) {
  const db = new Database(filename);
  try {
    db.exec("ANALYZE");
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}
