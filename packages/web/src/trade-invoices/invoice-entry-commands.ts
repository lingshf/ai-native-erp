import type { FormEvent } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import {
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  tradeOrderInvoicingSchema,
  type TradeInvoiceCommandDto,
} from "@erp/core/contracts/trade-documents";
import { masterRequest, type MasterDataFailure } from "../master-data-client.ts";
import {
  blankDraft,
  blankLine,
  draftFromOrder,
  failure,
  uncertain,
  type Draft,
  type Failure,
  type Pending,
  type T,
} from "./invoice-model.ts";
import { isInventoryRejectionKey } from "./inventory-rejection.ts";
import { storeSaved } from "./invoice-session.ts";
import type { InvoiceEntryState } from "./use-invoice-entry.ts";

export const MAX_INVOICE_LINES = 100;
export const lineFields = [
  "product",
  "taxCode",
  "quantity",
  "unitPrice",
  "discountPercent",
  "taxableCharge",
  "orderLineId",
] as const;
export type LineField = (typeof lineFields)[number];

function toCommand(company: CompanyDto, documentId: string, draft: Draft): TradeInvoiceCommandDto {
  return {
    company: company.code,
    documentId,
    side: draft.side,
    party: draft.party.trim(),
    externalInvoice: draft.externalInvoice,
    currency: draft.currency || company.currency,
    accountingDate: draft.accountingDate,
    documentDate: draft.documentDate,
    taxDate: draft.taxDate,
    orderId: draft.orderId.trim() || null,
    priceIncludesTax: draft.priceIncludesTax,
    rounding: draft.rounding,
    headerDimensions: {},
    matchingException: draft.exception ? { confirmed: true, reason: draft.reason } : null,
    lines: draft.lines.map((line) => ({
      lineId: line.lineId,
      product: line.product.trim(),
      taxCode: line.taxCode.trim() || null,
      quantity: line.quantity.trim(),
      unitPrice: line.unitPrice.trim(),
      discountPercent: line.discountPercent.trim(),
      taxableCharge: line.taxableCharge.trim(),
      orderLineId: line.orderLineId.trim() || null,
      dimensions: {},
    })),
  };
}

// One render's state plus the values derived from it; every command reads this snapshot.
export type InvoiceEntryContext = InvoiceEntryState & {
  company: CompanyDto;
  t: T;
  command: TradeInvoiceCommandDto;
  serialized: string;
  stale: boolean;
  locked: boolean;
};

export function invoiceEntryContext(
  state: InvoiceEntryState,
  company: CompanyDto,
  t: T,
): InvoiceEntryContext {
  const command = toCommand(company, state.documentId, state.draft);
  const serialized = JSON.stringify(command);
  const stale = state.preview !== null && state.preview.command !== serialized;
  const locked = state.busy || state.pending !== null;
  return { ...state, company, t, command, serialized, stale, locked };
}

function editDraft(entry: InvoiceEntryContext, change: Partial<Draft>) {
  entry.setDraft((current) => ({ ...current, ...change }));
  entry.setDirty(true);
  entry.setReceipt(null);
}

// Design decision 7: a new currency withdraws the preview and keeps the lines.
function changeCurrency(entry: InvoiceEntryContext, currency: string) {
  editDraft(entry, { currency });
  entry.setPreview(null);
}

function editLine(entry: InvoiceEntryContext, index: number, field: LineField, value: string) {
  editDraft(entry, {
    lines: entry.draft.lines.map((line, i) => (i === index ? { ...line, [field]: value } : line)),
  });
}

function removeLine(entry: InvoiceEntryContext, index: number) {
  editDraft(entry, { lines: entry.draft.lines.filter((_, i) => i !== index) });
}

function addLine(entry: InvoiceEntryContext) {
  const { lines } = entry.draft;
  if (lines.length >= MAX_INVOICE_LINES) return;
  const used = new Set(lines.map((line) => line.lineId));
  let n = lines.length + 1;
  while (used.has(`L${n}`)) n += 1;
  editDraft(entry, { lines: [...lines, blankLine(n)] });
}

function discardDraft(entry: InvoiceEntryContext) {
  if (entry.locked || !window.confirm(entry.t("tinv.discardConfirm"))) return;
  entry.setDraft(blankDraft());
  entry.setDocumentId(crypto.randomUUID());
  entry.setDirty(false);
  entry.setPreview(null);
  entry.setError(null);
  entry.setFromOrder(null);
}

async function fillFromOrder(entry: InvoiceEntryContext, orderId: string) {
  if (entry.locked) {
    entry.setFromOrder({ status: "locked", orderId });
    return;
  }
  entry.setBusy(true);
  entry.setFromOrder(null);
  try {
    const value = await masterRequest(
      `/api/v1/trade/orders/${encodeURIComponent(orderId)}/invoicing?company=${encodeURIComponent(entry.company.code)}`,
      tradeOrderInvoicingSchema,
    );
    const next = draftFromOrder(value);
    if (!next) {
      entry.setFromOrder({ status: "fullyInvoiced", orderId });
      return;
    }
    // Cancelled: the request status was already cleared above.
    if (entry.dirty && !window.confirm(entry.t("tinv.fromOrder.replaceConfirm"))) return;
    entry.setDraft(next);
    entry.setDocumentId(crypto.randomUUID());
    entry.setDirty(true);
    entry.setPreview(null);
    entry.setError(null);
    entry.setReceipt(null);
    entry.setFromOrder({ status: "loaded", orderId });
  } catch (issue) {
    // Only a confirmed NOT_FOUND means "no such order"; anything else (400 included) can be retried.
    const missing = (issue as MasterDataFailure | undefined)?.detail?.code === "NOT_FOUND";
    entry.setFromOrder({ status: missing ? "notFound" : "failed", orderId });
  } finally {
    entry.setBusy(false);
  }
}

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

async function runPreview(entry: InvoiceEntryContext, event: FormEvent) {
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

async function postInvoice(entry: InvoiceEntryContext, request: Pending) {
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

function confirmInvoice(entry: InvoiceEntryContext) {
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

// Binds the commands to one render's context, as the inline closures in InvoiceEntry did.
export function bindInvoiceCommands(entry: InvoiceEntryContext) {
  return {
    edit: (change: Partial<Draft>) => editDraft(entry, change),
    changeCurrency: (currency: string) => changeCurrency(entry, currency),
    editLine: (index: number, field: LineField, value: string) =>
      editLine(entry, index, field, value),
    removeLine: (index: number) => removeLine(entry, index),
    addLine: () => addLine(entry),
    discard: () => discardDraft(entry),
    fillFromOrder: (orderId: string) => fillFromOrder(entry, orderId),
    runPreview: (event: FormEvent) => runPreview(entry, event),
    post: (request: Pending) => postInvoice(entry, request),
    confirm: () => confirmInvoice(entry),
  };
}
export type InvoiceCommands = ReturnType<typeof bindInvoiceCommands>;
