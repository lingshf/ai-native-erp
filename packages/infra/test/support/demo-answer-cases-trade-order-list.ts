import type { TradeOrderListContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-19 (D1026): the tradeOrderList cases for the demo answer length guard (D990, D999) — a
// two-currency sample, the empty list and the widest context the reader can build: 10 currencies
// × both sides (20 groups), every amount at Number.MAX_SAFE_INTEGER minor units, all three
// invoicing statuses above 0, counts at their widest, filtered by dates, status and a party.
const max = Number.MAX_SAFE_INTEGER;
const amount = formatMinor(max, 2);
const base = { scope: "tradeOrderList", teaching: true, language: "zh" } as const;
type Group = TradeOrderListContext["groups"][number];

const group = (side: Group["side"], currency: string, values: Partial<Group> = {}): Group => ({
  side,
  currency,
  orderCount: 4,
  aiFilledCount: 1,
  lineCount: 6,
  net: "4000.00",
  tax: "520.00",
  gross: "4520.00",
  noneCount: 2,
  partialCount: 1,
  fullCount: 1,
  noneGross: "2260.00",
  partialGross: "1130.00",
  fullGross: "1130.00",
  ...values,
});

export const tradeOrderListSample: TradeOrderListContext = {
  ...base,
  filter: { side: null, from: null, to: null, invoicing: null, partyFiltered: false },
  orderCount: 9,
  groups: [
    group("AP", "CNY"),
    group("AR", "CNY", {
      noneCount: 0,
      partialCount: 0,
      fullCount: 4,
      noneGross: "0.00",
      partialGross: "0.00",
      fullGross: "4520.00",
    }),
    group("AR", "USD", {
      orderCount: 1,
      lineCount: 1,
      net: "100.00",
      tax: "13.00",
      gross: "113.00",
      noneCount: 0,
      partialCount: 1,
      fullCount: 0,
      noneGross: "0.00",
      partialGross: "113.00",
      fullGross: "0.00",
    }),
  ],
};

const empty: TradeOrderListContext = {
  ...base,
  filter: {
    side: "AP",
    from: "2026-01-01",
    to: "2026-01-31",
    invoicing: "none",
    partyFiltered: true,
  },
  orderCount: 0,
  groups: [],
};

const currencies = ["CNY", "AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "SGD", "USD"];
const widestGroup = (side: Group["side"], currency: string): Group => ({
  side,
  currency,
  orderCount: max,
  aiFilledCount: max,
  lineCount: max,
  net: amount,
  tax: amount,
  gross: amount,
  noneCount: max,
  partialCount: max,
  fullCount: max,
  noneGross: amount,
  partialGross: amount,
  fullGross: amount,
});

const widest: TradeOrderListContext = {
  ...base,
  filter: {
    side: null,
    from: "2026-01-01",
    to: "2026-12-31",
    invoicing: "partial",
    partyFiltered: true,
  },
  orderCount: max,
  groups: (["AP", "AR"] as const).flatMap((side) =>
    currencies.map((currency) => widestGroup(side, currency)),
  ),
};

export const tradeOrderListAnswerCases: readonly AnswerCase[] = [
  { name: "tradeOrderList sample", context: tradeOrderListSample },
  { name: "tradeOrderList empty", context: empty },
  { name: "tradeOrderList widest", context: widest },
];
