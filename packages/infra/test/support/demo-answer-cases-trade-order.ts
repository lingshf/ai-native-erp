import type { AiInterpretContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-16 (D1008): the tradeOrder cases for the demo answer length guard (D990, D999) — a partly
// invoiced sales order and the widest context the reader can build: 10 lines with 90 omitted,
// quantities at the contract's 12 + 6 digits (remaining negative, invoiced past the order),
// amounts at Number.MAX_SAFE_INTEGER minor units, credit notes and tax-inclusive prices.
const quantity = "999999999999.999999";
const amount = formatMinor(Number.MAX_SAFE_INTEGER, 2);
const base = {
  scope: "tradeOrder",
  teaching: true,
  language: "zh",
  currency: "CNY",
  orderDate: "2026-01-10",
  rounding: "line",
  aiFilled: false,
} as const;

const partial: AiInterpretContext = {
  ...base,
  side: "sales",
  priceIncludesTax: false,
  totals: { net: "150.00", tax: "19.50", gross: "169.50" },
  invoicing: "partial",
  lineCount: 2,
  lines: [
    { lineNo: 1, quantity: "10", invoicedQuantity: "4", creditedQuantity: "1", remaining: "6" },
    { lineNo: 2, quantity: "5", invoicedQuantity: "0", creditedQuantity: "0", remaining: "5" },
  ].map((line) => ({
    ...line,
    unitPrice: "10",
    discountPercent: "0",
    net: "75.00",
    tax: "9.75",
    gross: "84.75",
  })),
  omittedLines: 0,
};

const widest: AiInterpretContext = {
  ...base,
  side: "purchase",
  priceIncludesTax: true,
  totals: { net: amount, tax: amount, gross: amount },
  invoicing: "partial",
  lineCount: 100,
  lines: Array.from({ length: 10 }, (_line, at) => ({
    lineNo: 91 + at,
    quantity,
    unitPrice: quantity,
    discountPercent: "100",
    net: amount,
    tax: amount,
    gross: amount,
    invoicedQuantity: quantity,
    creditedQuantity: quantity,
    remaining: `-${quantity}`,
  })),
  omittedLines: 90,
};

export const tradeOrderAnswerCases: readonly AnswerCase[] = [
  { name: "tradeOrder partial", context: partial },
  { name: "tradeOrder widest", context: widest },
];
