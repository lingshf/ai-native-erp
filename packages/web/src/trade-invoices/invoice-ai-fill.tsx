import type { TradeInvoiceCommandDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { AiFillBars, useAiHandoff } from "../ai-fill.tsx";
import { blankDraft, type Draft } from "./invoice-model.ts";
import type { InvoiceEntryContext } from "./invoice-entry-commands.ts";

/** AI-03 (D853): the form draft of an AI invoice candidate, currency included (FX-08b rows). */
export function draftFromCommand(command: TradeInvoiceCommandDto): Draft {
  return {
    ...blankDraft(),
    side: command.side,
    party: command.party,
    externalInvoice: command.externalInvoice,
    currency: command.currency,
    accountingDate: command.accountingDate,
    documentDate: command.documentDate,
    taxDate: command.taxDate,
    orderId: command.orderId ?? "",
    priceIncludesTax: command.priceIncludesTax,
    rounding: command.rounding,
    exception: command.matchingException !== null,
    reason: command.matchingException?.reason ?? "",
    lines: command.lines.map((line, index) => ({
      lineId: `L${index + 1}`,
      product: line.product,
      taxCode: line.taxCode ?? "",
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountPercent: line.discountPercent,
      taxableCharge: line.taxableCharge,
      orderLineId: line.orderLineId ?? "",
    })),
  };
}

/**
 * AI-03 (D853): fills a new unsaved invoice from the command bar hand-off (rules in ai-fill.tsx)
 * and shows its bars. Loaded lazily (D837). A post in flight keeps its envelope, so the hand-off
 * is then refused with a notice; replacing other unsaved input asks first. The page's own guard
 * covers the dirty draft.
 */
export default function InvoiceAiFill(props: { entry: InvoiceEntryContext; language: Language }) {
  const { entry } = props;
  const { filled, notice } = useAiHandoff("tradeInvoices", entry.company.code, {
    locked: () => entry.locked,
    fill: ({ command }) => {
      if (entry.dirty && !window.confirm(entry.t("trade.leaveConfirm"))) return null;
      const documentId = crypto.randomUUID();
      entry.setDraft(draftFromCommand(command));
      entry.setDocumentId(documentId);
      entry.setAiOrigin(documentId);
      entry.setDirty(true);
      entry.setPreview(null);
      entry.setError(null);
      entry.setReceipt(null);
      entry.setFromOrder(null);
      return documentId;
    },
  });
  const aiFilled = filled === entry.documentId && entry.dirty;
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={props.language} />;
}
