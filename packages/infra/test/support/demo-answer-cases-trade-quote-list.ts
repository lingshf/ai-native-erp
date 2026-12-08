import type { TradeQuoteListContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-20 (D1032): the tradeQuoteList cases for the demo answer length guard (D990, D999) — a
// two-currency sample, the empty list and the widest context the reader can build: 10 currencies
// (10 groups), every amount at Number.MAX_SAFE_INTEGER minor units, all three statuses above 0 and
// counts at their widest.
const max = Number.MAX_SAFE_INTEGER;
const amount = formatMinor(max, 2);
const base = { scope: "tradeQuoteList", teaching: true, language: "zh" } as const;
type Group = TradeQuoteListContext["groups"][number];

const group = (currency: string, values: Partial<Group> = {}): Group => ({
  currency,
  quoteCount: 6,
  aiFilledCount: 2,
  lineCount: 9,
  net: "6000.00",
  tax: "780.00",
  gross: "6780.00",
  openCount: 3,
  expiredCount: 2,
  convertedCount: 1,
  openGross: "3390.00",
  expiredGross: "2260.00",
  convertedGross: "1130.00",
  ...values,
});

export const tradeQuoteListSample: TradeQuoteListContext = {
  ...base,
  businessDay: "2026-03-10",
  quoteCount: 7,
  groups: [
    group("CNY"),
    group("USD", {
      quoteCount: 1,
      aiFilledCount: 0,
      lineCount: 1,
      net: "100.00",
      tax: "13.00",
      gross: "113.00",
      openCount: 1,
      expiredCount: 0,
      convertedCount: 0,
      openGross: "113.00",
      expiredGross: "0.00",
      convertedGross: "0.00",
    }),
  ],
};

const empty: TradeQuoteListContext = {
  ...base,
  businessDay: "2026-03-10",
  quoteCount: 0,
  groups: [],
};

const currencies = ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];
const widest: TradeQuoteListContext = {
  ...base,
  businessDay: "2026-12-31",
  quoteCount: max,
  groups: currencies.map((currency) => ({
    currency,
    quoteCount: max,
    aiFilledCount: max,
    lineCount: max,
    net: amount,
    tax: amount,
    gross: amount,
    openCount: max,
    expiredCount: max,
    convertedCount: max,
    openGross: amount,
    expiredGross: amount,
    convertedGross: amount,
  })),
};

export const tradeQuoteListAnswerCases: readonly AnswerCase[] = [
  { name: "tradeQuoteList sample", context: tradeQuoteListSample },
  { name: "tradeQuoteList empty", context: empty },
  { name: "tradeQuoteList widest", context: widest },
];
