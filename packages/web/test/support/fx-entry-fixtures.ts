import type { TradeInvoicePreviewDto } from "@erp/core/contracts/trade-documents";
import { detail, fingerprint, response } from "./trade-invoice-fixtures.ts";
import { currencyCode, currencyRead, usdRate } from "./fx-amounts-fixtures.ts";

// FX-08b: what the API answers while a document is entered in a foreign currency — the company's
// currency register page, an FX rejection, and an invoice preview with the server's `fx`.

const recordedAt = "2026-01-01T00:00:00.000Z";
const registered = [
  { code: "JPY", scale: 0, active: true, recordedAt },
  { code: "GBP", scale: 2, active: false, recordedAt },
  { code: "USD", scale: 2, active: true, recordedAt },
];

/** GET /companies/DEFAULT/currencies (list or by code), or null for other paths. */
export function currencyReply(path: string): Response | Promise<Response> | null {
  if (path === "/api/v1/companies/DEFAULT/currencies")
    return response({ items: registered, nextCursor: null });
  const code = currencyCode(path);
  return code ? currencyRead(code) : null;
}

const rules = {
  FX_RATE_MISSING: [404, "NOT_FOUND", "date", "rateMissing"],
  FX_RATE_STALE: [409, "CONFLICT", "rate", "rateStale"],
  FX_CURRENCY_UNKNOWN: [400, "INVALID_REQUEST", "currency", "currencyUnknown"],
  FX_ITEM_SOURCE_MISSING: [409, "CONFLICT", "item", "itemSourceMissing"],
} as const;
export type FxReason = keyof typeof rules;

/** An FX rejection as the API sends it (fx-errors.ts). */
export function fxError(reason: FxReason, params: Record<string, string> = {}) {
  const [status, code, path, rule] = rules[reason];
  return response(
    {
      code,
      messageKey: `api.error.fx.${rule}`,
      params: { reason, ...params },
      fieldErrors: [{ path, messageKey: `api.error.fx.${rule}` }],
      requestId: "00000000-0000-4000-8000-000000000099",
      retryable: false,
    },
    status,
  );
}

const line = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});

/** The base invoice (100.00 + 13.00) previewed; in USD at `version` with EUR 91.23 + 11.86. */
export function invoicePreview(documentId: string, version: number | null): TradeInvoicePreviewDto {
  const { calculation } = detail({ orderId: null });
  const fx = version && {
    rate: { ...usdRate, version },
    ...{ netAccMinor: 9123, taxAccMinor: 1186, grossAccMinor: 10309 },
    lines: [
      {
        ...{ lineNo: 1, netAccMinor: 9123, deductibleTaxAccMinor: 1186 },
        ...{ expenseTaxAccMinor: 0, grossAccMinor: 10309 },
      },
    ],
  };
  return {
    ...{ fingerprint, side: "AP", externalNoNormalized: "INV-1", calculation },
    ...{ poMatch: "notApplicable", matches: [], dueDate: "2026-08-02", discountDate: "2026-07-10" },
    ...{ controlAccount: "2100", inventory: { lines: [] } },
    journal: {
      ...{ version: 1, company: "DEFAULT", currency: "EUR", scale: 2, draftId: documentId },
      ...{ draftRevision: 1, sourceRef: `TRADE:${documentId}`, date: "2026-07-03" },
      ...{ documentDate: "2026-07-03", taxDate: "2026-07-03", module: "TRADE", memo: "AP V1" },
      ...{ operation: "journal", originalId: null },
      journals: [
        {
          ...{ kind: "normal", role: "normal", debit: 10309, credit: 10309 },
          lines: [line("5000", 9123, 0), line("1400", 1186, 0), line("2100", 0, 10309)],
        },
      ],
    },
    ...(fx && { fx }),
  } as TradeInvoicePreviewDto;
}
