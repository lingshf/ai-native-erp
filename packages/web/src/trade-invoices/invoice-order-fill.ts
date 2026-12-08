import { tradeOrderInvoicingSchema } from "@erp/core/contracts/trade-documents";
import { masterRequest, type MasterDataFailure } from "../master-data-client.ts";
import type { InvoiceEntryContext } from "./invoice-entry-context.ts";
import { draftFromOrder } from "./invoice-model.ts";

export async function fillFromOrder(entry: InvoiceEntryContext, orderId: string) {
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
