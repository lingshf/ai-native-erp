// Trade reports web-test fixtures: one fictional AP invoice, its detail and a reconciliation row.
import { vi } from "vitest";
import { label, type LabelKey } from "../../src/ui/index.ts";

export const id = "00000000-0000-4000-8000-000000000001";
export const journalId = "00000000-0000-4000-8000-000000000002";
export const fingerprint = "a".repeat(64);
export const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);
export const reply = (value: unknown) => new Response(JSON.stringify(value));
export const company = {
  code: "DEFAULT",
  name: "Fictional",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual",
  revision: 1,
};
export const selected = {
  kind: "invoice",
  side: "AP",
  documentId: id,
  party: "V1",
  currency: "CNY",
  externalNo: "INV-HISTORY",
  version: 1,
  currentVersion: 2,
  accountingDate: "2026-01-05",
  documentDate: "2026-01-05",
  dueDate: "2026-02-04",
  remainingNetMinor: 7254,
  remainingTaxMinor: 943,
  remainingGrossMinor: 8197,
  remainingAccGrossMinor: 8197,
  overdueDays: 0,
  ageingBucket: "notDue",
  controlAccount: "2100",
  sourceReference: `TRADE-AP-INV:${id}`,
  journalId,
};
export const totals = {
  currency: "CNY",
  invoiceGrossMinor: 8197,
  notDue: 8197,
  overdue1_30: 0,
  overdue31_60: 0,
  overdue61_90: 0,
  overdue91Plus: 0,
  creditGrossMinor: 0,
  advanceGrossMinor: 0,
  accGrossMinor: 8197,
};
export const report = {
  company: "DEFAULT",
  basis: "monthEnd",
  asOf: "2026-01-31",
  ageingDate: "2026-01-31",
  snapshot: fingerprint,
  items: [selected],
  totals: [totals],
  accountingTotal: { currency: "CNY", grossMinor: 8197 },
  nextCursor: null,
};
export const current = {
  kind: "invoice",
  itemId: id,
  side: "AP",
  party: "V1",
  externalNo: "INV-HISTORY",
  controlAccount: "2100",
  dimensions: {},
  segments: [{ dimensions: {}, gross: 8197, remainingGross: 4098 }],
  currency: "CNY",
  accountingDate: "2026-01-05",
  documentDate: "2026-01-05",
  dueDate: "2026-02-04",
  discountDate: "2026-01-12",
  discountPercent: "1.5",
  allowPartialDiscount: true,
  gross: 8197,
  net: 7254,
  tax: 943,
  remainingGross: 4098,
  remainingNet: 3627,
  remainingTax: 471,
  status: "open",
  revision: 2,
};
export const document = {
  documentId: id,
  side: "AP",
  party: "V1",
  externalNo: "INV-HISTORY",
  externalNoNormalized: "INV-HISTORY",
  currency: "CNY",
  accountingDate: "2026-01-05",
  documentDate: "2026-01-05",
  taxDate: "2026-01-05",
  dueDate: "2026-02-04",
  discountDate: "2026-01-12",
  orderId: null,
  poMatch: "notApplicable",
  exceptionReason: null,
  net: 7254,
  tax: 943,
  gross: 8197,
  journalId,
  receiptKey: id,
  fingerprint,
  commandHash: fingerprint,
  postedAt: "2026-01-05T00:00:00.000Z",
  controlAccount: "2100",
  controlDimensions: {},
  lines: [
    {
      lineId: "L1",
      lineNo: 1,
      product: "SERVICE",
      account: "5000",
      taxCode: "VAT",
      taxRateId: "VAT13",
      ratePercent: "13",
      quantity: "1",
      unitPrice: "81.97",
      discountPercent: "0",
      taxableCharge: "0",
      net: 7254,
      tax: 943,
      gross: 8197,
      deductibleTax: 943,
      orderId: null,
      orderLineId: null,
      expectedNet: null,
      matchStatus: "notApplicable",
    },
  ],
};
export function mockApi(held = false) {
  const reads: string[] = [];
  let release: ((response: Response) => void) | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path) => {
      const url = new URL(String(path), "http://localhost");
      reads.push(`${url.pathname}${url.search}`);
      if (url.pathname === "/api/v1/companies")
        return reply({ items: [company], nextCursor: null });
      if (url.pathname === "/api/v1/trade/reports/open-items") {
        if (held && url.searchParams.get("month") === "2026-02")
          return new Promise<Response>((resolve) => {
            release = resolve;
          });
        return reply(report);
      }
      if (url.pathname === `/api/v1/trade/reports/open-items/${id}`)
        return reply({
          company: "DEFAULT",
          asOf: "2026-01-31",
          selected,
          current,
          document,
          originalDocumentId: null,
          actions: [],
          settlements: [],
        });
      if (url.pathname === "/api/v1/trade/reports/reconciliation")
        return reply({
          company: "DEFAULT",
          asOf: "2026-01-31",
          basis: "debitMinusCredit",
          scope: "companyAllParties",
          rows: [
            {
              account: "2100",
              subledgerMinor: -8197,
              tradeGlMinor: -7000,
              openingGlMinor: -1197,
              otherSourceMinor: -700,
              glMinor: -8897,
              tradeDifferenceMinor: 0,
              differenceMinor: -700,
            },
          ],
        });
      if (url.pathname === `/api/v1/journals/${journalId}`)
        return reply({
          chain: [],
          businessEventId: null,
          entry: {
            id: journalId,
            sourceRef: selected.sourceReference,
            date: "2026-01-05",
            documentDate: "2026-01-05",
            taxDate: "2026-01-05",
            module: "TRADE",
            memo: "Original fictional voucher",
            operation: "journal",
            postedAt: "2026-01-05T00:00:00.000Z",
            fingerprint,
            aiFilled: false,
            kind: "normal",
            role: "normal",
            debit: 8197,
            credit: 8197,
            lines: ["2100", "5000"].map((account, index) => ({
              account,
              debit: index ? 8197 : 0,
              credit: index ? 0 : 8197,
              dimensions: {},
              dimensionOrigins: {},
              role: "business",
              suspense: null,
              balancing: null,
              historical: null,
              group: null,
            })),
          },
        });
      if (["/api/v1/journals", "/api/v1/accounts", "/api/v1/dimensions"].includes(url.pathname))
        return reply({ items: [], nextCursor: null });
      throw new Error(`Unexpected ${url}`);
    }),
  );
  return {
    reads,
    release: (response: Response) => {
      if (!release) throw new Error("Missing delayed response");
      release(response);
    },
  };
}
