import type { AiInterpretContext, TradeQuoteContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-17 (D1012): the tradeQuote cases for the demo answer length guard (D990, D999) — a two-line
// sample and the widest context the reader can build in each status: 10 lines with 90 more
// omitted, quantity and unit price at the contract's widest decimal, line amounts at
// Number.MAX_SAFE_INTEGER minor units and totals at 100 times that, tax-inclusive, AI-drafted.
const max = Number.MAX_SAFE_INTEGER;
const decimal = "999999999999.999999";
const amount = formatMinor(max, 2);
const total = (BigInt(max) * 100n).toString().replace(/(\d{2})$/u, ".$1");
const base = { scope: "tradeQuote", teaching: true, language: "zh", currency: "CNY" } as const;

const sample: TradeQuoteContext = {
  ...base,
  quoteDate: "2026-03-10",
  validUntil: "2026-04-09",
  businessDay: "2026-03-10",
  status: "open",
  daysToExpiry: 30,
  priceIncludesTax: false,
  rounding: "line",
  aiFilled: false,
  totals: { net: "1500.00", tax: "195.00", gross: "1695.00" },
  lineCount: 2,
  lines: [
    {
      lineNo: 1,
      quantity: "10",
      unitPrice: "100",
      discountPercent: "0",
      net: "1000.00",
      tax: "130.00",
      gross: "1130.00",
    },
    {
      lineNo: 2,
      quantity: "5",
      unitPrice: "100",
      discountPercent: "0",
      net: "500.00",
      tax: "65.00",
      gross: "565.00",
    },
  ],
  omittedLines: 0,
};

const widestOpen: TradeQuoteContext = {
  ...base,
  quoteDate: "2026-12-31",
  validUntil: "2026-12-31",
  businessDay: "2026-12-31",
  status: "open",
  daysToExpiry: 0,
  priceIncludesTax: true,
  rounding: "document",
  aiFilled: true,
  totals: { net: total, tax: total, gross: total },
  lineCount: 100,
  lines: Array.from({ length: 10 }, (_line, at) => ({
    lineNo: at + 1,
    quantity: decimal,
    unitPrice: decimal,
    discountPercent: "99.999999",
    net: amount,
    tax: amount,
    gross: amount,
  })),
  omittedLines: 90,
};

const widest = (status: TradeQuoteContext["status"]): AiInterpretContext => ({
  ...widestOpen,
  status,
  validUntil: status === "expired" ? "2026-12-30" : widestOpen.validUntil,
  daysToExpiry: status === "open" ? 99_999 : null,
});

export const tradeQuoteAnswerCases: readonly AnswerCase[] = [
  { name: "tradeQuote sample", context: sample },
  { name: "tradeQuote widest open", context: widest("open") },
  { name: "tradeQuote widest expired", context: widest("expired") },
  { name: "tradeQuote widest converted", context: widest("converted") },
];
