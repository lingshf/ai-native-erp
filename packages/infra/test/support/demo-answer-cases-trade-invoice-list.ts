import type { TradeInvoiceListContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-18 (D1021): the tradeInvoiceList cases for the demo answer length guard (D990, D999) — a
// two-currency sample with a cancelled invoice, the empty list and the widest context the reader
// can build: 10 currencies × both sides (20 groups), every amount at Number.MAX_SAFE_INTEGER minor
// units, all five buckets above 0, counts at their widest, filtered by side, dates and a party.
const max = Number.MAX_SAFE_INTEGER;
const amount = formatMinor(max, 2);
const base = { scope: "tradeInvoiceList", teaching: true, language: "zh" } as const;
type Group = TradeInvoiceListContext["groups"][number];

const group = (side: Group["side"], currency: string, values: Partial<Group> = {}): Group => ({
  side,
  currency,
  invoiceCount: 3,
  aiFilledCount: 1,
  gross: "3000.00",
  openCount: 2,
  settledCount: 1,
  cancelledCount: 0,
  cancelledGross: "0.00",
  remaining: "1500.00",
  notDue: "500.00",
  overdue1_30: "0.00",
  overdue31_60: "1000.00",
  overdue61_90: "0.00",
  overdue91Plus: "0.00",
  ...values,
});

export const tradeInvoiceListSample: TradeInvoiceListContext = {
  ...base,
  businessDay: "2026-03-10",
  filter: { side: null, from: null, to: null, partyFiltered: false },
  invoiceCount: 7,
  groups: [
    group("AP", "CNY"),
    group("AR", "CNY", {
      invoiceCount: 3,
      cancelledCount: 1,
      cancelledGross: "800.00",
      settledCount: 0,
      remaining: "2200.00",
      notDue: "0.00",
      overdue31_60: "0.00",
      overdue1_30: "200.00",
      overdue91Plus: "2000.00",
    }),
    group("AR", "USD", {
      invoiceCount: 1,
      openCount: 1,
      settledCount: 0,
      gross: "120.50",
      remaining: "120.50",
      notDue: "120.50",
      overdue31_60: "0.00",
    }),
  ],
};

const empty: TradeInvoiceListContext = {
  ...base,
  businessDay: "2026-03-10",
  filter: { side: "AP", from: "2026-01-01", to: "2026-01-31", partyFiltered: true },
  invoiceCount: 0,
  groups: [],
};

const currencies = ["CNY", "AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "SGD", "USD"];
const widestGroup = (side: Group["side"], currency: string): Group => ({
  side,
  currency,
  invoiceCount: max,
  aiFilledCount: max,
  gross: amount,
  openCount: max,
  settledCount: max,
  cancelledCount: max,
  cancelledGross: amount,
  remaining: amount,
  notDue: amount,
  overdue1_30: amount,
  overdue31_60: amount,
  overdue61_90: amount,
  overdue91Plus: amount,
});

const widest: TradeInvoiceListContext = {
  ...base,
  businessDay: "2026-12-31",
  filter: { side: null, from: "2026-01-01", to: "2026-12-31", partyFiltered: true },
  invoiceCount: max,
  groups: (["AP", "AR"] as const).flatMap((side) =>
    currencies.map((currency) => widestGroup(side, currency)),
  ),
};

export const tradeInvoiceListAnswerCases: readonly AnswerCase[] = [
  { name: "tradeInvoiceList sample", context: tradeInvoiceListSample },
  { name: "tradeInvoiceList empty", context: empty },
  { name: "tradeInvoiceList widest", context: widest },
];
