import { expect, it } from "vitest";
import {
  intentDefaultTaxCode,
  intentInvoiceCommand,
  intentJournalDraft,
  intentPartySides,
  intentPrefilter,
  intentProductSides,
  type TradeConfig,
} from "@erp/core/domain";
import { tradeInvoiceCommandSchema } from "@erp/core/contracts";

// AI-02 (D851): the narrow model output, its strict per-field parse and the deterministic completion.
const window = { name: "Fictional", from: "2026-01-01", to: "2026-12-31" };
const party = (
  role: "vendor" | "customer" | "both",
  apProfile: string | null,
  arProfile: string | null,
  active = true,
): TradeConfig<"tradeParty"> => ({
  kind: "tradeParty",
  code: "P",
  active,
  revision: 1,
  data: {
    ...window,
    role,
    apProfile,
    arProfile,
    terms: null,
    allowedTaxCodes: [],
    defaultDimensions: {},
  },
});
const product = (
  data: Partial<TradeConfig<"tradeProduct">["data"]>,
): TradeConfig<"tradeProduct"> => ({
  kind: "tradeProduct",
  code: "G",
  active: true,
  revision: 1,
  data: {
    ...window,
    type: "service",
    expenseAccount: null,
    revenueAccount: null,
    allowedTaxCodes: [],
    defaultDimensions: {},
    ...data,
  },
});
const tax = (code: string, from: string, active = true): TradeConfig<"taxCode"> => ({
  kind: "taxCode",
  code,
  active,
  revision: 1,
  data: {
    ...window,
    mode: "ordinary",
    deductiblePercent: "100",
    inputAccount: "1400",
    outputAccount: "2200",
    rates: [{ id: "R", from, to: "2026-12-31", ratePercent: "13" }],
  },
});

it("gives a party a side only when it is active, in force and has the role and profile for it", () => {
  expect(intentPartySides(party("both", "PAY", "REC"), "2026-01-01")).toEqual(["AP", "AR"]);
  expect(intentPartySides(party("vendor", "PAY", "REC"), "2026-01-01")).toEqual(["AP"]);
  expect(intentPartySides(party("customer", "PAY", "REC"), "2026-01-01")).toEqual(["AR"]);
  expect(intentPartySides(party("both", null, "REC"), "2026-01-01")).toEqual(["AR"]);
  expect(intentPartySides(party("both", "PAY", "REC", false), "2026-01-01")).toEqual([]);
  expect(intentPartySides(party("both", "PAY", "REC"), "2027-01-01")).toEqual([]);
});

it("gives a product AP from its expense (stock: inventory) account and AR from its revenue account", () => {
  const at = "2026-01-01";
  expect(intentProductSides(product({ expenseAccount: "5000" }), at)).toEqual(["AP"]);
  expect(intentProductSides(product({ revenueAccount: "4000" }), at)).toEqual(["AR"]);
  const stock = { type: "stock" as const, expenseAccount: "5000", revenueAccount: "4000" };
  expect(intentProductSides(product(stock), at)).toEqual(["AR"]);
  expect(intentProductSides(product({ ...stock, inventoryAccount: "1500" }), at)).toEqual([
    "AP",
    "AR",
  ]);
});

it("picks the first allowed tax code (ascending) that is active with a rate on the date, else null", () => {
  const codes = new Map([
    ["A", tax("A", "2026-01-01", false)],
    ["B", tax("B", "2026-02-01")],
    ["C", tax("C", "2026-01-01")],
  ]);
  expect(intentDefaultTaxCode(["C", "B", "A", "Z"], codes, "2026-01-01")).toBe("C");
  expect(intentDefaultTaxCode(["C", "B"], codes, "2026-02-01")).toBe("B");
  expect(intentDefaultTaxCode(["A", "Z"], codes, "2026-01-01")).toBeNull();
});

it("prefilters names found in the prompt first, then the rest by ascending code, up to the limit", () => {
  const items = ["D", "A", "C", "B"].map((code) => ({ code, name: `Name ${code}` }));
  expect(intentPrefilter(items, "for Name C and Name D", 3).map((item) => item.code)).toEqual([
    "C",
    "D",
    "A",
  ]);
});

it("completes the journal draft and the invoice command exactly as the AI-02 table says", () => {
  const draft = intentJournalDraft(
    {
      kind: "journal",
      memo: "Rent",
      explanation: "",
      lines: [
        { account: "5000", side: "debit", amount: "3000", dimensions: {} },
        { account: "1000", side: "credit", amount: "3000", dimensions: {} },
      ],
    },
    "J-1",
    "2026-03",
  );
  expect(draft).toMatchObject({
    id: "J-1",
    revision: 0,
    sourceRef: "AI-J-1",
    date: "2026-03-01",
    kind: "normal",
  });
  expect(draft.lines.map(({ debit, credit }) => [debit, credit])).toEqual([
    ["3000", "0"],
    ["0", "3000"],
  ]);
  const context = {
    company: { code: "AI", name: "Synthetic", currency: "CNY", scale: 2 },
    period: { month: "2026-03", date: "2026-03-01" },
    products: [
      { code: "G", name: "Goods", type: "service", sides: ["AP" as const], taxCode: "VAT" },
    ],
  };
  const id = "00000000-0000-4000-8000-000000000001";
  const command = intentInvoiceCommand(
    {
      kind: "invoice",
      side: "AP",
      party: "V1",
      explanation: "",
      lines: [
        { product: "G", quantity: "10", unitPrice: "20" },
        { product: "H", quantity: "1", unitPrice: "5" },
      ],
    },
    id,
    context,
  );
  const line = { discountPercent: "0", taxableCharge: "0", orderLineId: null, dimensions: {} };
  expect(tradeInvoiceCommandSchema.parse(command)).toEqual({
    company: "AI",
    documentId: id,
    side: "AP",
    party: "V1",
    externalInvoice: `AI-${id}`,
    currency: "CNY",
    accountingDate: "2026-03-01",
    documentDate: "2026-03-01",
    taxDate: "2026-03-01",
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: [
      { lineId: "1", product: "G", taxCode: "VAT", quantity: "10", unitPrice: "20", ...line },
      { lineId: "2", product: "H", taxCode: null, quantity: "1", unitPrice: "5", ...line },
    ],
  });
});
