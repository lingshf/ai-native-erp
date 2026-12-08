import type { InvoiceEntryContext } from "./invoice-entry-context.ts";
import { blankDraft, blankLine, type Draft } from "./invoice-model.ts";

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

export function editDraft(entry: InvoiceEntryContext, change: Partial<Draft>) {
  entry.setDraft((current) => ({ ...current, ...change }));
  entry.setDirty(true);
  entry.setReceipt(null);
}

// Design decision 7: a new currency withdraws the preview and keeps the lines.
export function changeCurrency(entry: InvoiceEntryContext, currency: string) {
  editDraft(entry, { currency });
  entry.setPreview(null);
}

export function editLine(
  entry: InvoiceEntryContext,
  index: number,
  field: LineField,
  value: string,
) {
  editDraft(entry, {
    lines: entry.draft.lines.map((line, i) => (i === index ? { ...line, [field]: value } : line)),
  });
}

export function removeLine(entry: InvoiceEntryContext, index: number) {
  editDraft(entry, { lines: entry.draft.lines.filter((_, i) => i !== index) });
}

export function addLine(entry: InvoiceEntryContext) {
  const { lines } = entry.draft;
  if (lines.length >= MAX_INVOICE_LINES) return;
  const used = new Set(lines.map((line) => line.lineId));
  let n = lines.length + 1;
  while (used.has(`L${n}`)) n += 1;
  editDraft(entry, { lines: [...lines, blankLine(n)] });
}

export function discardDraft(entry: InvoiceEntryContext) {
  if (entry.locked || !window.confirm(entry.t("tinv.discardConfirm"))) return;
  entry.setDraft(blankDraft());
  entry.setDocumentId(crypto.randomUUID());
  entry.setDirty(false);
  entry.setPreview(null);
  entry.setError(null);
  entry.setFromOrder(null);
}
