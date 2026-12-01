// FX-10a/b: the 100-line USD sale through production HTTP (preview, confirm) and the untimed
// trade-action resets that undo it, shared by F2 (invoice) and F3 (its partial receipt).
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
} from "@erp/core/contracts";
import { COMPANY, INVOICE_DAY, usdSale } from "./fx-fixture.ts";
import type { LedgerProbe } from "./fx-probe.ts";
import type { Server } from "./tax.ts";
import { tradeLoad } from "./trade-fixture.ts";

export const SALE_PREVIEW_PATH = "/api/v1/trade/invoices/preview";
export const SALE_CONFIRM_PATH = "/api/v1/trade/invoices";

/** Previews a fresh USD sale and checks its 100 lines, balanced journal and snapshot rate. */
export async function previewSale(server: Server) {
  const command = usdSale();
  const preview = await server.http(SALE_PREVIEW_PATH, tradeInvoicePreviewSchema, command);
  const { calculation, journal, fx } = preview.value;
  assert.equal(calculation.lines.length, tradeLoad.invoiceLines);
  for (const entry of journal.journals) assert.equal(entry.debit, entry.credit, "balanced journal");
  assert.deepEqual(fx && { validFrom: fx.rate.validFrom, version: fx.rate.version }, {
    validFrom: INVOICE_DAY,
    version: 1,
  });
  const currencyLines = journal.journals[0]?.lines.filter((line) => line.fx).length ?? 0;
  assert.ok(currencyLines >= tradeLoad.invoiceLines, "every revenue line keeps its USD amount");
  return { command, preview, currencyLines };
}
type Previewed = Awaited<ReturnType<typeof previewSale>>;

/** Confirms a previewed sale under a new idempotency key and checks its stored currency rows. */
export async function confirmSale(server: Server, probe: LedgerProbe, sale: Previewed) {
  const { command, preview, currencyLines } = sale;
  const rate = preview.value.fx?.rate;
  const confirmed = await server.http(SALE_CONFIRM_PATH, tradeInvoiceReceiptSchema, {
    command,
    fingerprint: preview.value.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    rate: rate && { validFrom: rate.validFrom, version: rate.version },
  });
  const receipt = confirmed.value;
  assert.equal(receipt.documentId, command.documentId);
  assert.equal(receipt.gross, preview.value.calculation.gross);
  assert.equal(receipt.journalIds.length, 1);
  assert.equal(probe.currencyLines(receipt.journalIds[0] as string), currencyLines);
  return { ...confirmed, documentId: receipt.documentId, entryId: receipt.journalIds[0] as string };
}

/** The header every untimed reset action shares: a new id, all three dates on `day`. */
export const actionHeader = (day: string) => ({
  company: COMPANY,
  actionId: randomUUID(),
  accountingDate: day,
  documentDate: day,
  taxDate: day,
});

/** Previews and confirms one trade action (FX-06) through production HTTP; returns its journals. */
export async function postTradeAction(server: Server, command: Record<string, unknown>) {
  const preview = await server.http(
    "/api/v1/trade/actions/preview",
    tradeActionPreviewSchema,
    command,
  );
  const receipt = await server.http("/api/v1/trade/actions", tradeActionReceiptSchema, {
    command,
    fingerprint: preview.value.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  return receipt.value.journalIds;
}

/** Untimed reset: cancels the confirmed invoice's open item at `revision` on `day`. */
export async function cancelSale(server: Server, itemId: string, revision: number, day: string) {
  const journalIds = await postTradeAction(server, {
    ...actionHeader(day),
    kind: "cancel",
    itemId,
    revision,
    relatedRevision: null,
    reason: "FX-10 bench reset",
  });
  assert.equal(journalIds.length, 1);
  return journalIds[0] as string;
}
