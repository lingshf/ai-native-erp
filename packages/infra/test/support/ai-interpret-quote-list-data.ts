import type { QuoteListGroup, StoredQuote } from "./ai-interpret-quote-list-http.ts";
import { writeQuotes } from "./ai-interpret-quote-list-http.ts";
import { saveQuote } from "./ai-interpret-quote-http.ts";
import type { Call } from "./textbook-http.ts";

// AI-20 (D1032) quote fixture on business day D = 2026-03-10 (AI-17's FIXED_NOW). Every constant
// below is worked out by hand from these quotes; see the comments on each group.
export const D_PLUS_1 = "2026-03-11T12:00:00.000Z";
/** Used by one quote only and never the business day: must not reach the adapter. */
export const UNIQUE_QUOTE_DATE = "2026-02-17";
export const UNIQUE_VALID_UNTIL = "2026-04-30";
export const CONVERTED_ORDER = "SO-Q20ZX";
/** Saved through the API: 1 × 100.00 and 2 × 100.00 less 10 %, 13 % tax → 280.00 + 36.40. */
export const SAVED_QUOTE = "QT-Q20S";

const line = (net: bigint, tax: bigint) => [net, tax, net + tax] as const;
const cny = (quoteId: string, validUntil: string, lines: StoredQuote["lines"]) => ({
  quoteId,
  currency: "CNY",
  quoteDate: "2026-03-01",
  validUntil,
  lines,
});

export const storedQuotes: readonly StoredQuote[] = [
  // Open on its last day, D.
  { ...cny("QT-Q20A", "2026-03-10", [line(10_000n, 1_300n)]), ai: true },
  // Expired: valid until D − 1.
  cny("QT-Q20B", "2026-03-09", [line(20_000n, 2_600n), line(10_000n, 1_300n)]),
  // Open: valid until D + 1.
  { ...cny("QT-Q20C", "2026-03-11", [line(30_000n, 3_900n)]), ai: true },
  // Converted, though valid until D − 1: conversion wins over expiry.
  { ...cny("QT-Q20D", "2026-03-09", [line(5_000n, 650n)]), orderId: CONVERTED_ORDER },
  // The only USD quote, on dates no other quote uses.
  {
    quoteId: "QT-Q20U",
    currency: "USD",
    quoteDate: UNIQUE_QUOTE_DATE,
    validUntil: UNIQUE_VALID_UNTIL,
    lines: [line(100_000n, 13_000n)],
  },
];

/** Saves QT-Q20S through the API, then writes the other five quotes straight to the database. */
export async function seedQuoteList(started: { call: Call; target: { filename: string } }) {
  await saveQuote(started.call, SAVED_QUOTE);
  writeQuotes(started.target.filename, storedQuotes);
}

const zeroStatuses = {
  openCount: 0,
  openGross: "0.00",
  expiredCount: 0,
  expiredGross: "0.00",
  convertedCount: 0,
  convertedGross: "0.00",
};

/**
 * CNY on D: S, A, B, C, D — 5 quotes, A and C AI-drafted, 2 + 1 + 2 + 1 + 1 = 7 lines;
 * net 280.00 + 100.00 + 300.00 + 300.00 + 50.00 = 1030.00, tax 36.40 + 13.00 + 39.00 + 39.00 +
 * 6.50 = 133.90, gross 1163.90. Open S, A, C: 316.40 + 113.00 + 339.00 = 768.40; expired B
 * 339.00; converted D 56.50.
 */
export const cnyOnD: QuoteListGroup = {
  currency: "CNY",
  quoteCount: 5,
  aiFilledCount: 2,
  lineCount: 7,
  net: "1030.00",
  tax: "133.90",
  gross: "1163.90",
  openCount: 3,
  openGross: "768.40",
  expiredCount: 1,
  expiredGross: "339.00",
  convertedCount: 1,
  convertedGross: "56.50",
};

/** CNY on D + 1: A (valid until D) moves to expired, 768.40 − 113.00 and 339.00 + 113.00. */
export const cnyOnDPlus1: QuoteListGroup = {
  ...cnyOnD,
  openCount: 2,
  openGross: "655.40",
  expiredCount: 2,
  expiredGross: "452.00",
};

/** The one USD quote, U: open on D and D + 1. */
export const usdGroup: QuoteListGroup = {
  currency: "USD",
  quoteCount: 1,
  aiFilledCount: 0,
  lineCount: 1,
  net: "1000.00",
  tax: "130.00",
  gross: "1130.00",
  ...zeroStatuses,
  openCount: 1,
  openGross: "1130.00",
};
