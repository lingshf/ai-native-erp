import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import {
  type AiPort,
  type SettlementMatchContext,
  TradeMasterService,
} from "@erp/core/application";
import { aiSettlementSuggestResultSchema } from "@erp/core/contracts/ai-settlement-suggest";
import type { TradeWrite } from "@erp/core/domain";
import { expect } from "vitest";
import { aiHttpFixture } from "./ai-http.ts";
import { configBase, configWindow, invoice, line, seedTradeMasters } from "./trade-ledger.ts";

// AI-08 (D866) test support: company AI with M1 (customer and vendor) and M2 (customer) on
// immediate terms, so every due date equals its document date. The hand-checked items are
// A 1,130.00 due 01-10, B 2,260.00 due 01-20 and C 565.00 due 02-05, all AR for M1 in CNY.

export type MatchFixture = Awaited<ReturnType<typeof matchFixture>>;
export const matchDate = "2026-02-20";
export const matchBody = (amount: string, changes: object = {}) => ({
  company: "AI",
  side: "AR",
  party: "M1",
  currency: "CNY",
  date: matchDate,
  amount,
  language: "zh",
  ...changes,
});

const party = (code: string, role: "both" | "customer"): TradeWrite => ({
  ...configBase,
  company: "AI",
  kind: "tradeParty",
  code,
  data: {
    ...configWindow,
    role,
    apProfile: role === "both" ? "PAY" : null,
    arProfile: "REC",
    terms: "N0",
    allowedTaxCodes: ["VAT"],
    defaultDimensions: {},
  },
});

/** Posts one CONSULT (AR) or RENT (AP) invoice of `net` + 13% VAT; returns its open item id. */
async function postInvoice(
  fixture: Awaited<ReturnType<typeof aiHttpFixture>>,
  side: "AP" | "AR",
  partyCode: string,
  date: string,
  net: string,
) {
  const command = invoice({
    company: "AI",
    side,
    party: partyCode,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    lines: [line({ product: side === "AR" ? "CONSULT" : "RENT", quantity: "1", unitPrice: net })],
  });
  const preview = await fixture.tradeDocs.preview(command);
  await fixture.tradeDocs.confirm({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  return command.documentId;
}

/** `aiHttpFixture` plus January and February open for trade, M1/M2 and the posted A, B and C. */
export async function matchFixture(port: AiPort, provider?: "copilot" | "demo") {
  const fixture = await aiHttpFixture(port, provider);
  const trade = new TradeMasterService(fixture.store);
  await seedTradeMasters(fixture.master, trade, "AI", 2);
  await trade.save({
    ...configBase,
    company: "AI",
    kind: "tradeTerms",
    code: "N0",
    data: {
      ...configWindow,
      dueDays: 0,
      discountDays: 0,
      discountPercent: "0",
      allowPartialDiscount: false,
    },
  });
  for (const write of [party("M1", "both"), party("M2", "customer")]) await trade.save(write);
  const items = {
    a: await postInvoice(fixture, "AR", "M1", "2026-01-10", "1000.00"),
    b: await postInvoice(fixture, "AR", "M1", "2026-01-20", "2000.00"),
    c: await postInvoice(fixture, "AR", "M1", "2026-02-05", "500.00"),
  };
  return {
    ...fixture,
    items,
    postInvoice: (side: "AP" | "AR", code: string, date: string, net: string) =>
      postInvoice(fixture, side, code, date, net),
  };
}

const cloned = [
  "trade_item_sources",
  "open_items",
  "trade_invoice_terms",
  "trade_control_segments",
];

/** Copies open item `source` (with its source, terms and segments rows) once per change set. */
export function cloneItems(
  filename: string,
  source: string,
  changes: readonly object[],
  company = "AI",
) {
  const db = new Database(filename);
  try {
    return db.transaction(() =>
      changes.map((change) => {
        const itemId = randomUUID();
        for (const table of cloned)
          for (const row of db
            .prepare(`SELECT * FROM ${table} WHERE company_id=? AND item_id=?`)
            .all(company, source) as Record<string, unknown>[]) {
            const next: Record<string, unknown> = { ...row, item_id: itemId };
            for (const [key, value] of Object.entries(change)) if (key in row) next[key] = value;
            if (table === "trade_item_sources") next.external_no = `CLONE-${itemId.slice(0, 8)}`;
            const columns = Object.keys(next);
            db.prepare(
              `INSERT INTO ${table}(${columns.join(",")}) VALUES(${columns.map(() => "?").join(",")})`,
            ).run(...Object.values(next));
          }
        return itemId;
      }),
    )();
  } finally {
    db.close();
  }
}

export async function askMatch(fixture: MatchFixture, body: unknown) {
  const response = await fixture.send("settlement-suggest", body);
  expect(response.status).toBe(200);
  return aiSettlementSuggestResultSchema.parse(await response.json());
}

/** A port answering every `match` call with `reply`, counting the calls. */
export function scriptedPort(reply: (context: SettlementMatchContext) => unknown) {
  const calls: unknown[] = [];
  const port: AiPort = {
    complete: async (input) => {
      calls.push(structuredClone(input));
      if (input.mode !== "match") throw new Error(`Unexpected mode ${input.mode}`);
      return JSON.stringify(reply(input.context));
    },
  };
  return { port, calls };
}
