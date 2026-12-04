import type { TradeMasterService } from "@erp/core/application";
import type { TradeWrite } from "@erp/core/domain";
import type { IntentFixture } from "./ai-intent.ts";
import { configWindow, seedTradeMasters } from "./trade-ledger.ts";

// AI-07 (D865) hand-computed fixture: company AI (CNY, scale 2) with tax code V13 at 13%, product P
// (stock, default V13, so usable for AP and AR), vendor S and customer C. Nothing else trades.
const kept = new Set(["N30", "PAY", "REC"]);

/** Periods, control accounts, terms and profiles from the shared seed; then the D865 masters. */
export async function seedD865(target: IntentFixture) {
  const filtered = {
    save: (command: TradeWrite) =>
      kept.has(command.code) ? target.trade.save(command) : Promise.resolve(),
  } as unknown as TradeMasterService;
  await seedTradeMasters(target.master, filtered, "AI", 1);
  await saveInventoryAccount(target);
  const base = { company: "AI", active: true, expectedRevision: 0 };
  const party = { ...configWindow, defaultDimensions: {}, terms: "N30", allowedTaxCodes: ["V13"] };
  const writes = [
    {
      ...base,
      kind: "taxCode",
      code: "V13",
      data: {
        ...configWindow,
        mode: "ordinary",
        deductiblePercent: "100",
        inputAccount: "1400",
        outputAccount: "2200",
        rates: [{ id: "R13", from: "2026-01-01", to: "2026-12-31", ratePercent: "13" }],
      },
    },
    {
      ...base,
      kind: "tradeParty",
      code: "S",
      data: { ...party, name: "Supplier S", role: "vendor", apProfile: "PAY", arProfile: null },
    },
    {
      ...base,
      kind: "tradeParty",
      code: "C",
      data: { ...party, name: "Customer C", role: "customer", apProfile: null, arProfile: "REC" },
    },
    stockProduct("P", "Product P", "V13"),
  ] as TradeWrite[];
  for (const write of writes) await target.trade.save(write);
}

/** Inventory control account 1310 of company AI, which a stock product books to. */
export async function saveInventoryAccount(target: IntentFixture) {
  await target.master.saveAccount(
    "AI",
    {
      code: "1310",
      name: "Inventory",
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
}

/** A stock product of company AI on account 1310: the one type that both buys and sells (AP and AR). */
export const stockProduct = (code: string, name: string, taxCode: string) =>
  ({
    company: "AI",
    active: true,
    expectedRevision: 0,
    kind: "tradeProduct",
    code,
    data: {
      ...configWindow,
      defaultDimensions: {},
      name,
      type: "stock",
      expenseAccount: null,
      revenueAccount: "4000",
      inventoryAccount: "1310",
      cogsAccount: "5000",
      shrinkageAccount: "5000",
      overageAccount: "4000",
      allowedTaxCodes: [taxCode],
    },
  }) as TradeWrite;

/** The full completed commands of AC2, hand-written; the id is the candidate's preview-only one. */
export const d865Order = (orderId: string) => ({
  company: "AI",
  orderId,
  side: "AP",
  party: "S",
  currency: "CNY",
  orderDate: "2026-01-01",
  priceIncludesTax: false,
  rounding: "line",
  lines: [d865Line("10", "20")],
});
export const d865Quote = (quoteId: string) => ({
  company: "AI",
  quoteId,
  party: "C",
  currency: "CNY",
  quoteDate: "2026-01-01",
  validUntil: "2026-01-31",
  priceIncludesTax: false,
  rounding: "line",
  lines: [d865Line("5", "30")],
});
const d865Line = (quantity: string, unitPrice: string) => ({
  lineId: "L1",
  product: "P",
  taxCode: "V13",
  quantity,
  unitPrice,
  discountPercent: "0",
  taxableCharge: "0",
});

/** D865 ②: the upper-case form of a UUID v4. */
export const upperUuidV4 = /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/u;
