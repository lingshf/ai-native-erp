import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeQuoteCommandDto } from "@erp/core/contracts/trade-quotes";
import { type Draft, blankLine, toCommandLines } from "../trade-orders/order-draft.ts";

/** An order draft's terms and lines, numbered and dated as a quote; always a sale. */
export type QuoteDraft = Pick<Draft, "party" | "priceIncludesTax" | "rounding" | "lines"> & {
  quoteId: string;
  quoteDate: string;
  validUntil: string;
};

/** A new quote dated and valid on the server's business day (D659). */
export const blankQuoteDraft = (businessDay: string): QuoteDraft => ({
  quoteId: "",
  party: "",
  quoteDate: businessDay,
  validUntil: businessDay,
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
