import type { AiInterpretContext, TradeInvoiceContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-21 (D1038): the tradeInvoice cases for the demo answer length guard (D990, D999) — a
// two-line sample and the widest context the reader can build in each of the four states: 10
// lines with 90 more omitted, quantity and unit price at the contract's widest decimal, amounts at
// Number.MAX_SAFE_INTEGER minor units and totals at 100 times that, all five adjustment kinds with
// a payment, AI-drafted.
const max = Number.MAX_SAFE_INTEGER;
const decimal = "999999999999.999999";
const amount = formatMinor(max, 2);
const total = (BigInt(max) * 100n).toString().replace(/(\d{2})$/u, ".$1");
const base = { scope: "tradeInvoice", teaching: true, language: "zh", currency: "CNY" } as const;
const none = { count: 0, gross: "0.00" };

const sample: TradeInvoiceContext = {
  ...base,
  side: "AR",
  accountingDate: "2026-02-01",
  documentDate: "2026-02-01",
  dueDate: "2026-03-01",
  discountDate: null,
  discountPercent: null,
  businessDay: "2026-03-10",
  status: "open",
  overdueDays: 9,
  poMatch: "notApplicable",
  fromOrder: false,
  aiFilled: false,
  totals: { net: "1500.00", tax: "195.00", gross: "1695.00" },
  remaining: { net: "1000.00", tax: "130.00", gross: "1130.00" },
  settlements: { count: 1, gross: "565.00", cash: "565.00", discount: "0.00" },
  actions: { advance: none, credit: none, apply: none, cancel: none, reverse: none },
  lineCount: 2,
  lines: [
    {
      lineNo: 1,
      quantity: "10",
      unitPrice: "100",
      discountPercent: "0",
      ratePercent: "13",
      net: "1000.00",
      tax: "130.00",
      gross: "1130.00",
    },
    {
      lineNo: 2,
      quantity: "5",
      unitPrice: "100",
      discountPercent: "0",
      ratePercent: "13",
      net: "500.00",
      tax: "65.00",
      gross: "565.00",
    },
  ],
  omittedLines: 0,
};

const busy = { count: 99_999, gross: total };
const widestOpen: TradeInvoiceContext = {
  ...base,
  side: "AP",
  accountingDate: "2026-12-31",
  documentDate: "2026-12-31",
  dueDate: "2026-12-31",
  discountDate: "2026-12-31",
  discountPercent: "99.999999",
  businessDay: "2026-12-31",
  status: "open",
  overdueDays: 0,
  poMatch: "exception",
  fromOrder: true,
  aiFilled: true,
  totals: { net: total, tax: total, gross: total },
  remaining: { net: total, tax: total, gross: total },
  settlements: { count: 99_999, gross: total, cash: total, discount: total },
  actions: { advance: busy, credit: busy, apply: busy, cancel: busy, reverse: busy },
  lineCount: 100,
  lines: Array.from({ length: 10 }, (_line, at) => ({
    lineNo: at + 1,
    quantity: decimal,
    unitPrice: decimal,
    discountPercent: "99.999999",
    ratePercent: "99.999999",
    net: amount,
    tax: amount,
    gross: amount,
  })),
  omittedLines: 90,
};

const widest = (
  status: TradeInvoiceContext["status"],
  overdueDays: number | null,
): AiInterpretContext => ({ ...widestOpen, status, overdueDays });

export const tradeInvoiceAnswerCases: readonly AnswerCase[] = [
  { name: "tradeInvoice sample", context: sample },
  { name: "tradeInvoice widest open, not overdue", context: widest("open", 0) },
  { name: "tradeInvoice widest open, overdue", context: widest("open", 99_999) },
  { name: "tradeInvoice widest settled", context: widest("settled", null) },
  { name: "tradeInvoice widest cancelled", context: widest("cancelled", null) },
];
