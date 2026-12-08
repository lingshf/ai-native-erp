import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoiceCommandDto } from "@erp/core/contracts/trade-documents";
import type { Draft, T } from "./invoice-model.ts";
import type { InvoiceEntryState } from "./use-invoice-entry.ts";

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
