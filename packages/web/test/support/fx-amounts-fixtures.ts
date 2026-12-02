import {
  tradeActionCommandSchema,
  type TradeActionCommandDto,
} from "@erp/core/contracts/trade-documents";
import { detail, error, response } from "./trade-invoice-fixtures.ts";

// FX-08a: what the API answers for foreign amounts — each currency's scale (JPY 0, USD 2), a USD
// invoice with the server's accounting-currency `fx`, and action previews with a realized difference.

type Item = { readonly itemId: string; readonly currency: string; readonly gross: number };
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

export function referencedId(command: TradeActionCommandDto): string {
  switch (command.kind) {
    case "advance":
      return "";
    case "credit":
      return command.invoiceId;
    case "apply":
      return command.sourceId;
    case "cancel":
      return command.itemId;
    case "reverse":
      return command.items[0]?.itemId ?? "";
  }
}

const journalLine = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});

/**
 * A preview of the command against the referenced item: it is cancelled, and a foreign item
 * realizes `realized` in the accounting currency (negative = loss, D737 sign).
 */
export function actionPreview(body: string, find: (id: string) => Item, realized: number) {
  const command = tradeActionCommandSchema.parse(JSON.parse(body));
  const item = find(referencedId(command));
  const share = { itemId: item.itemId, histAccMinor: 0, unrealizedAccMinor: 0 };
  const fx =
    item.currency === "EUR" ? {} : { fx: { items: [{ ...share, realizedAccMinor: realized }] } };
  return {
    fingerprint: "a".repeat(64),
    kind: command.kind,
    gross: item.gross,
    changes: [{ before: item, after: { ...item, status: "cancelled", remainingGross: 0 } }],
    creditLines: [],
    links: [item.itemId],
    ...fx,
    journal: {
      ...{ version: 1, company: "DEFAULT", currency: "EUR", scale: 2, draftId: command.actionId },
      ...{ draftRevision: 0, sourceRef: `TRADE-${command.kind.toUpperCase()}:${command.actionId}` },
      ...{ date: command.accountingDate, documentDate: command.documentDate },
      ...{ taxDate: command.taxDate, module: "TRADE", memo: "Fictional action" },
      ...{ operation: "journal", originalId: null },
      journals: [
        {
          ...{ kind: "normal", role: "normal", debit: 4321, credit: 4321 },
          lines: [journalLine("2100", 4321, 0), journalLine("1000", 0, 4321)],
        },
      ],
    },
  };
}
