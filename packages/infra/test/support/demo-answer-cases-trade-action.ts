import type { TradeActionContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-24 (D1079 §6): the tradeAction cases for the demo answer length guard (D990) — the five
// kinds in CNY, a foreign advance, credit and apply (each run in zh / en × teaching on / off:
// 20 + 6 groups and more), 11 changes of which 10 are sent, and the widest context the reader can
// build: 10 changes and 10 return lines of 100, every amount at Number.MAX_SAFE_INTEGER minor units.
const base = {
  scope: "tradeAction",
  teaching: true,
  language: "zh",
  side: "AR",
  currency: "CNY",
  accountingDate: "2026-02-10",
  changeCount: 1,
} as const;

type Change = TradeActionContext["changes"][number];
const change = (
  itemKind: Change["itemKind"],
  beforeRemaining: string | null,
  afterRemaining: string,
  status: Change["status"] = "open",
): Change => ({ itemKind, beforeRemaining, afterRemaining, status });

export const advance: TradeActionContext = {
  ...base,
  kind: "advance",
  gross: "500.00",
  changes: [change("advance", null, "500.00")],
};

export const credit: TradeActionContext = {
  ...base,
  kind: "credit",
  gross: "113.00",
  changeCount: 2,
  changes: [change("invoice", "1130.00", "1130.00"), change("credit", null, "113.00")],
  creditLines: [
    {
      quantity: "1",
      net: "100.00",
      tax: "13.00",
      deductibleTax: "13.00",
      returnCost: "60.00",
      marginEffect: "-40.00",
    },
  ],
  creditLineCount: 1,
};

export const apply: TradeActionContext = {
  ...base,
  kind: "apply",
  gross: "300.00",
  changeCount: 2,
  changes: [change("advance", "500.00", "200.00"), change("invoice", "1130.00", "830.00")],
};

export const cancel: TradeActionContext = {
  ...base,
  kind: "cancel",
  gross: "1130.00",
  changes: [change("invoice", "1130.00", "0.00", "cancelled")],
};

export const reverse: TradeActionContext = {
  ...base,
  kind: "reverse",
  gross: "1130.00",
  changeCount: 2,
  changes: [change("invoice", "0.00", "1130.00"), change("advance", "0.00", "1130.00")],
};

const usd = { currency: "USD", side: "AP" } as const;
export const foreignAdvance: TradeActionContext = {
  ...advance,
  ...usd,
  fx: { rate: "7.20000000", accountingCurrency: "CNY", accountingGross: "3600.00" },
};
export const foreignCredit: TradeActionContext = {
  ...credit,
  ...usd,
  creditLines: [{ quantity: "1", net: "100.00", tax: "13.00", deductibleTax: "13.00" }],
  fx: { rate: "7.10000000", accountingCurrency: "CNY", accountingGross: "802.30" },
};
export const foreignApply: TradeActionContext = {
  ...apply,
  ...usd,
  fx: { accountingCurrency: "CNY", realized: "12.00", realizedEffect: "loss" },
};

export const elevenChanges: TradeActionContext = {
  ...reverse,
  changeCount: 11,
  changes: Array.from({ length: 10 }, () => change("invoice", "0.00", "113.00")),
};

const max = formatMinor(Number.MAX_SAFE_INTEGER, 2);
const widest: TradeActionContext = {
  ...base,
  ...usd,
  kind: "credit",
  accountingDate: "2026-12-31",
  gross: max,
  changeCount: 100,
  changes: Array.from({ length: 10 }, () => change("invoice", max, max, "cancelled")),
  creditLines: Array.from({ length: 10 }, () => ({
    quantity: "999999999999.999999",
    net: max,
    tax: max,
    deductibleTax: max,
    returnCost: max,
    marginEffect: `-${max}`,
  })),
  creditLineCount: 100,
  fx: { rate: "99999999.99999999", accountingCurrency: "CNY", accountingGross: max },
};

export const tradeActionAnswerCases: readonly AnswerCase[] = [
  { name: "tradeAction advance", context: advance },
  { name: "tradeAction credit with return", context: credit },
  { name: "tradeAction apply", context: apply },
  { name: "tradeAction cancel", context: cancel },
  { name: "tradeAction reverse", context: reverse },
  { name: "tradeAction foreign advance", context: foreignAdvance },
  { name: "tradeAction foreign credit", context: foreignCredit },
  { name: "tradeAction foreign apply (loss)", context: foreignApply },
  { name: "tradeAction 10 of 11 changes", context: elevenChanges },
  { name: "tradeAction widest foreign credit, 10 of 100", context: widest },
];
