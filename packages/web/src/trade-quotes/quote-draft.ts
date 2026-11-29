import type { CompanyDto, TradeQuoteCommandDto } from "@erp/core/contracts";
import { type Draft, blankLine, localToday, toCommandLines } from "../trade-orders/order-draft.ts";

/** An order draft's terms and lines, numbered and dated as a quote; always a sale. */
export type QuoteDraft = Pick<Draft, "party" | "priceIncludesTax" | "rounding" | "lines"> & {
  quoteId: string;
  quoteDate: string;
  validUntil: string;
};

export const blankQuoteDraft = (): QuoteDraft => ({
  quoteId: "",
  party: "",
  quoteDate: localToday(),
  validUntil: localToday(),
  priceIncludesTax: false,
  rounding: "line",
  lines: [blankLine(1)],
});

export const toQuoteCommand = (company: CompanyDto, draft: QuoteDraft): TradeQuoteCommandDto => ({
  company: company.code,
  quoteId: draft.quoteId.trim(),
  party: draft.party.trim(),
  currency: company.currency,
  quoteDate: draft.quoteDate,
  validUntil: draft.validUntil,
  priceIncludesTax: draft.priceIncludesTax,
  rounding: draft.rounding,
  lines: toCommandLines(draft.lines),
});
