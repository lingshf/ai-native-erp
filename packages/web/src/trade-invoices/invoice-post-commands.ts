import type { FormEvent } from "react";
import {
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  type TradeInvoiceCommandDto,
} from "@erp/core/contracts/trade-documents";
import { masterRequest } from "../master-data-client.ts";
import { isInventoryRejectionKey } from "./inventory-rejection.ts";
import type { InvoiceEntryContext } from "./invoice-entry-context.ts";
import { blankDraft, failure, uncertain, type Failure, type Pending } from "./invoice-model.ts";
import { storeSaved } from "./invoice-session.ts";

// Stores the preview of `command`, or clears the preview and returns why it failed.
async function fetchPreview(
  entry: InvoiceEntryContext,
  command: TradeInvoiceCommandDto,
): Promise<Failure | null> {
  try {
    const value = await masterRequest("/api/v1/trade/invoices/preview", tradeInvoicePreviewSchema, {
      method: "POST",
      body: command,
    });
    entry.setPreview({ value, command: JSON.stringify(command) });
    return null;
  } catch (issue) {
    entry.setPreview(null);
    return failure(issue);
  }
}

export async function runPreview(entry: InvoiceEntryContext, event: FormEvent) {
  event.preventDefault();
  if (entry.locked) return;
  entry.setBusy(true);
  entry.setError(null);
  entry.setReceipt(null);
  entry.setError(await fetchPreview(entry, entry.command));
  entry.setBusy(false);
}

// Design §5 C2 / C3: a stale fingerprint (inventory cost moved) previews again; an inventory
// rejection withdraws the preview, so confirm stays unavailable until the draft is fixed.
// The rule decides by key: missing display params only hide facts, never keep the preview.
// FX-08b: a corrected rate (FX_RATE_STALE) previews again the same way and is shown as a notice.
async function confirmRejected(entry: InvoiceEntryContext, request: Pending, issue: Failure) {
  if (issue.key === "tinv.issue.stale" || issue.fx?.reason === "FX_RATE_STALE")
    return (await fetchPreview(entry, request.command)) ?? issue;
  if (isInventoryRejectionKey(issue.key)) entry.setPreview(null);
  return issue;
}

export async function postInvoice(entry: InvoiceEntryContext, request: Pending) {
  entry.setBusy(true);
  entry.setError(null);
  entry.setRetry(false);
  try {
    const value = await masterRequest("/api/v1/trade/invoices", tradeInvoiceReceiptSchema, {
      method: "POST",
      body: {
        command: request.command,
        fingerprint: request.fingerprint,
        idempotencyKey: request.key,
        confirmation: "POST",
        ...(request.rate && { rate: request.rate }),
        ...(request.aiFilled && { aiFilled: true }),
      },
    });
    entry.setReceipt(value);
    entry.setPending(null);
    entry.setPreview(null);
    entry.setFromOrder(null);
    entry.setDraft(blankDraft());
    entry.setDocumentId(crypto.randomUUID());
    entry.setDirty(false);
    void entry.client.invalidateQueries({ queryKey: ["trade-invoices", entry.company.code] });
    entry.firstField.current?.focus();
  } catch (issue) {
    if (uncertain(issue)) {
      entry.setRetry(true);
      entry.setError({ key: "tinv.uncertain", path: null });
    } else {
      entry.setPending(null);
      entry.setError(await confirmRejected(entry, request, failure(issue)));
    }
  } finally {
    entry.setBusy(false);
  }
}

export function confirmInvoice(entry: InvoiceEntryContext) {
  const { preview, stale, locked, company, draft, documentId, dirty } = entry;
  if (!preview || stale || locked) return;
  const rate = preview.value.fx?.rate;
  const request: Pending = {
    command: JSON.parse(preview.command) as TradeInvoiceCommandDto,
    fingerprint: preview.value.fingerprint,
    key: crypto.randomUUID(),
    ...(rate && { rate: { validFrom: rate.validFrom, version: rate.version } }),
    ...(entry.aiOrigin === documentId && { aiFilled: true }),
  };
  // D7: the original envelope must be durable before the request can reach the server.
  if (!storeSaved(company.code, { draft, documentId, dirty, pending: request })) {
    entry.setError({ key: "tinv.storageFailed", path: null });
    return;
  }
  entry.setPending(request);
  void postInvoice(entry, request);
}
