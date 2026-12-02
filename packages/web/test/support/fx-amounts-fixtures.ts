import { detail, error, response } from "./trade-invoice-fixtures.ts";

// FX-08a: what the API answers for foreign amounts — each currency's scale (JPY 0, USD 2) and a
// USD invoice with the server's accounting-currency `fx`. Action results: fx-action-results.ts.

export type CurrencyReply = (code: string) => Response | Promise<Response>;

const scales: Record<string, number> = { JPY: 0, USD: 2 };

/** GET /companies/DEFAULT/currencies/:code, the FX-02 by-code read. */
export const currencyRead: CurrencyReply = (code) =>
  code in scales
    ? response({ code, scale: scales[code], active: true, recordedAt: "2026-01-01T00:00:00.000Z" })
    : error(404, "NOT_FOUND");

export const currencyCode = (path: string) =>
  /^\/api\/v1\/companies\/DEFAULT\/currencies\/([A-Z]{3})$/u.exec(path)?.[1];

const base = detail();
export const usdRate = {
  type: "spot" as const,
  currency: "USD",
  validFrom: "2026-07-01",
  version: 1,
  rate: "0.91234567",
  factor: 1 as const,
};
/** The base invoice (net 100.00, tax 13.00, one line) in USD, posted at 0.91234567. */
export const usdInvoice = {
  ...base,
  document: {
    ...base.document,
    currency: "USD",
    fx: {
      rate: usdRate,
      netAccMinor: 9123,
      taxAccMinor: 1186,
      grossAccMinor: 10309,
      lines: [
        {
          lineNo: 1,
          netAccMinor: 9123,
          deductibleTaxAccMinor: 1186,
          expenseTaxAccMinor: 0,
          grossAccMinor: 10309,
        },
      ],
    },
  },
  calculation: { ...base.calculation, currency: "USD" },
  openItem: { ...base.openItem, currency: "USD" },
};
