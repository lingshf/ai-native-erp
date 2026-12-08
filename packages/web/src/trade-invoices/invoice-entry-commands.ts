import type { FormEvent } from "react";
import {
  addLine,
  changeCurrency,
  discardDraft,
  editDraft,
  editLine,
  removeLine,
  type LineField,
} from "./invoice-draft-commands.ts";
import type { InvoiceEntryContext } from "./invoice-entry-context.ts";
import type { Draft, Pending } from "./invoice-model.ts";
import { fillFromOrder } from "./invoice-order-fill.ts";
import { confirmInvoice, postInvoice, runPreview } from "./invoice-post-commands.ts";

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
