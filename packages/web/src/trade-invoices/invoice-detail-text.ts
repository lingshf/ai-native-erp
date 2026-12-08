import { label, type LabelKey, type Language } from "../ui/index.ts";
import {
  detailLabel,
  isDetailKey,
  type TradeInvoiceDetailKey,
} from "../ui/trade-invoice-detail-labels.ts";

/** A label key of the invoice detail: a shared label or one of its own (TINV-06). */
export type InvoiceDetailKey = Exclude<LabelKey, "shell.httpError"> | TradeInvoiceDetailKey;
export type InvoiceDetailT = (key: InvoiceDetailKey) => string;

/** The label lookup every part of the invoice detail uses. */
export const invoiceDetailT =
  (language: Language): InvoiceDetailT =>
  (key) =>
    isDetailKey(key) ? detailLabel(language, key) : label(language, key);
