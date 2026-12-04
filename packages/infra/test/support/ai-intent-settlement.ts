import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { FxService, TradeDocumentService, type AiPort } from "@erp/core/application";
import type { TradeWrite } from "@erp/core/domain";
import { vi } from "vitest";
import { intentFixture, type IntentFixture } from "./ai-intent.ts";
import { rateOf } from "./fx-trade-fixture.ts";
import { configBase, configWindow, invoice, line } from "./trade-ledger.ts";

// AI-13 (D906) test support: company AI and customer C with the hand-checked items INV-1
// 1,130.00 due 01-10, INV-2 2,260.00 due 01-20 and INV-3 565.00 due 02-05, all AR in CNY and all
// dated in January so a settlement on the intent date 2026-01-31 may take any of them.

export type SettlementIntentFixture = Awaited<ReturnType<typeof settlementIntentFixture>>;

const terms = (code: string, dueDays: number): TradeWrite => ({
  ...configBase,
  company: "AI",
  kind: "tradeTerms",
  code,
  data: {
    ...configWindow,
    dueDays,
    discountDays: 0,
    discountPercent: "0",
    allowPartialDiscount: false,
  },
});
const customer = (termsCode: string, expectedRevision: number): TradeWrite => ({
  ...configBase,
  company: "AI",
  kind: "tradeParty",
  code: "C",
  expectedRevision,
  data: {
    ...configWindow,
    role: "customer",
    apProfile: null,
    arProfile: "REC",
    terms: termsCode,
    allowedTaxCodes: ["VAT"],
    defaultDimensions: {},
  },
});

export interface IntentInvoice {
  readonly side: "AP" | "AR";
  readonly party: string;
  readonly date: string;
  readonly net: string;
  readonly externalInvoice?: string;
  readonly currency?: string;
}

/** Posts one CONSULT (AR) or RENT (AP) invoice of `net` + 13% VAT; returns its open item id. */
export async function postIntentInvoice(fixture: IntentFixture, posted: IntentInvoice) {
  const { side, party, date, net } = posted;
  const command = invoice({
    company: "AI",
    side,
    party,
    externalInvoice: posted.externalInvoice ?? `INV-${randomUUID().slice(0, 8)}`,
    currency: posted.currency ?? "CNY",
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    lines: [line({ product: side === "AR" ? "CONSULT" : "RENT", quantity: "1", unitPrice: net })],
  });
  const preview = await fixture.tradeDocs.preview(command);
  const rate = rateOf(preview);
  await fixture.tradeDocs.confirm({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    ...(rate && { rate }),
  });
  return command.documentId;
}

const ar = (date: string, net: string, externalInvoice: string): IntentInvoice => ({
  side: "AR",
  party: "C",
  date,
  net,
  externalInvoice,
});

/** `intentFixture` plus customer C and its three items; INV-3 is dated 01-05 on 31-day terms. */
export async function settlementIntentFixture(port: AiPort, provider: "copilot" | "demo") {
  const fixture = await intentFixture(port, provider);
  for (const write of [terms("N0", 0), terms("N31", 31), customer("N0", 0)])
    await fixture.trade.save(write);
  const items = {
    inv1: await postIntentInvoice(fixture, ar("2026-01-10", "1000.00", "INV-1")),
    inv2: await postIntentInvoice(fixture, ar("2026-01-20", "2000.00", "INV-2")),
    inv3: "",
  };
  await fixture.trade.save(customer("N31", 1));
  items.inv3 = await postIntentInvoice(fixture, ar("2026-01-05", "500.00", "INV-3"));
  return { ...fixture, items };
}

const fxPolicy = {
  realizedGain: "6511",
  realizedLoss: "6521",
  unrealizedGain: "6611",
  unrealizedLoss: "6621",
};

/** FX gain and loss accounts and settings for AI, then each currency with an optional spot rate (from 01-01 by default). */
export async function enableCurrencies(
  fixture: IntentFixture,
  currencies: readonly { code: string; scale: number; rate?: string; validFrom?: string }[],
) {
  const revenue = await fixture.master.account("AI", "4000");
  const expense = await fixture.master.account("AI", "5000");
  for (const [key, code] of Object.entries(fxPolicy)) {
    const template = key.endsWith("Gain") ? revenue : expense;
    await fixture.master.saveAccount("AI", { ...template, code, name: `FX ${key}` }, 0);
  }
  const fx = new FxService(fixture.store);
  await fx.saveSettings("AI", { ...fxPolicy, effectiveFrom: "2026-01-01" });
  for (const { code, scale, rate, validFrom = "2026-01-01" } of currencies) {
    await fx.registerCurrency("AI", { code, scale });
    if (rate)
      await fx.addRate("AI", {
        type: "spot",
        currency: code,
        validFrom,
        rate,
        factor: 1,
      });
  }
}

/**
 * Spies on the open-item read and the settlement preview. Install before the fixture (the API
 * binds the methods); `reset()` after seeding so only the intent's calls are counted.
 */
export function settlementSpies() {
  const reads = vi.spyOn(TradeDocumentService.prototype, "openItems");
  const previews = vi.spyOn(TradeDocumentService.prototype, "previewSettlement");
  return {
    reads,
    previews,
    reset() {
      reads.mockClear();
      previews.mockClear();
    },
  };
}

/**
 * Removes `currency`'s rates behind the store's back, as a broken restore would; rates are
 * append-only, so no supported path leaves a posted foreign item without a rate later on.
 */
export function withdrawRates(filename: string, currency: string) {
  const db = new Database(filename);
  try {
    // The posted item keeps pointing at the withdrawn rate, as it would after such a restore.
    db.pragma("foreign_keys = OFF");
    db.exec("DROP TRIGGER fx_rates_no_delete");
    db.prepare("DELETE FROM fx_rates WHERE currency = ?").run(currency);
    db.exec(
      "CREATE TRIGGER fx_rates_no_delete BEFORE DELETE ON fx_rates BEGIN SELECT RAISE(ABORT,'immutable fx rates'); END",
    );
  } finally {
    db.close();
  }
}
