// AI-31 `tradeConfig` (D1167) interpretation tests: one row of each kind in company AI, saved
// straight through the repository. The party and the product name 25 tax codes and 25 default
// dimensions, and the tax code holds 25 rates, so each list is cut to 20 with 5 omitted.
import type { TradeConfig, TradeKind } from "@erp/core/domain";
import type { aiHttpFixture } from "./ai-http.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;

const SAVED_AT = "2026-01-02T08:00:00.000Z";
const span = { from: "2026-01-01", to: "2026-12-31" } as const;
const saved = { active: true, revision: 1 } as const;

const numbered = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${String(index).padStart(2, "0")}`);
/** 25 tax codes, T00–T24; only T00 is saved, the rest are codes the lists name. */
export const manyTaxCodes = numbered("T", 25);
/** 25 default dimensions D00–D24 (keys sorted), each with one value. */
export const manyDimensions = Object.fromEntries(numbered("D", 25).map((key) => [key, "V1"]));
/** 25 rate segments, one per fortnight, given out of order so the context must sort them. */
const manyRates = numbered("R", 25)
  .map((id, index) => {
    const start = new Date(Date.UTC(2026, 0, 1 + 14 * index)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(2026, 0, 14 + 14 * index)).toISOString().slice(0, 10);
    return { id, from: start, to: end, ratePercent: String(index % 2 === 0 ? 13 : 9) };
  })
  .reverse();

export const tradeRows = {
  terms: {
    ...saved,
    kind: "tradeTerms",
    code: "N30",
    data: {
      ...span,
      name: "Net 30, 2/10",
      dueDays: 30,
      discountDays: 10,
      discountPercent: "2",
      allowPartialDiscount: false,
    },
  },
  partialTerms: {
    ...saved,
    kind: "tradeTerms",
    code: "N30P",
    data: {
      ...span,
      name: "Net 30, partial 1.5/7",
      dueDays: 30,
      discountDays: 7,
      discountPercent: "1.5",
      allowPartialDiscount: true,
    },
  },
  plainTerms: {
    ...saved,
    kind: "tradeTerms",
    code: "N60",
    data: {
      ...span,
      name: "Net 60",
      dueDays: 60,
      discountDays: 0,
      discountPercent: "0",
      allowPartialDiscount: false,
    },
  },
  apProfile: {
    ...saved,
    kind: "tradeProfile",
    code: "PAY",
    data: {
      ...span,
      name: "Payables",
      side: "AP",
      controlAccount: "2000",
      advanceAccount: "1000",
      cashAccount: "1000",
      discountAccount: "4000",
    },
  },
  arProfile: {
    ...saved,
    kind: "tradeProfile",
    code: "REC",
    data: {
      ...span,
      name: "Receivables",
      side: "AR",
      controlAccount: "1200",
      advanceAccount: "2000",
      cashAccount: "1000",
      discountAccount: "4000",
    },
  },
  taxCode: {
    ...saved,
    kind: "taxCode",
    code: "T00",
    data: {
      ...span,
      name: "Input VAT, 60% deductible",
      mode: "ordinary",
      deductiblePercent: "60",
      inputAccount: "1000",
      outputAccount: "2000",
      rates: manyRates,
    },
  },
  exempt: {
    ...saved,
    kind: "taxCode",
    code: "EXEMPT",
    data: {
      ...span,
      name: "Exempt",
      mode: "exempt",
      deductiblePercent: "100",
      inputAccount: null,
      outputAccount: null,
      rates: [{ id: "E", ...span, ratePercent: "0" }],
    },
  },
  vendor: {
    ...saved,
    active: false,
    kind: "tradeParty",
    code: "V1",
    data: {
      ...span,
      name: "Fictional vendor",
      role: "vendor",
      apProfile: "PAY",
      arProfile: null,
      terms: "N30",
      allowedTaxCodes: ["T00"],
      defaultDimensions: {},
    },
  },
  party: {
    ...saved,
    kind: "tradeParty",
    code: "B1",
    data: {
      ...span,
      name: "Fictional partner",
      role: "both",
      apProfile: "PAY",
      arProfile: "REC",
      terms: "N30",
      allowedTaxCodes: manyTaxCodes,
      defaultDimensions: manyDimensions,
    },
  },
  product: {
    ...saved,
    kind: "tradeProduct",
    code: "RENT",
    data: {
      ...span,
      name: "Office rent",
      type: "expense",
      expenseAccount: "4000",
      revenueAccount: null,
      allowedTaxCodes: manyTaxCodes,
      defaultDimensions: manyDimensions,
    },
  },
} as const satisfies Record<string, TradeConfig>;

/** Saves every row at revision 1, the terms and profiles before the parties that name them. */
export async function seedTradeRows(fixture: Fixture) {
  await fixture.store.write(async (repo) => {
    for (const row of Object.values(tradeRows))
      await repo.saveTradeConfig("AI", row as TradeConfig, 0, SAVED_AT);
  });
}

/** The request scope that names `row` at its saved revision. */
export function tradeScope(row: { kind: TradeKind; code: string }, revision = 1) {
  return { kind: "tradeConfig", configKind: row.kind, code: row.code, revision };
}

export const tradeConfigBody = (scope: object, company = "AI") => ({
  company,
  month: "2026-01",
  scope,
  teaching: true,
  language: "zh",
});
