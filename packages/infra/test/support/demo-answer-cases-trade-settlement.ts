import type { TradeSettlementContext } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-23 (D1072): the tradeSettlement cases for the demo answer length guard (D990) — a full
// settlement with a cash discount, a partial one, a foreign-currency payment (loss) and receipt
// (gain), and the widest context the reader can build: 10 partial allocations of 100 items, every
// amount at Number.MAX_SAFE_INTEGER minor units, totals at 100 times that, in a foreign currency.
const max = Number.MAX_SAFE_INTEGER;
const amount = formatMinor(max, 2);
const total = (BigInt(max) * 100n).toString().replace(/(\d{2})$/u, ".$1");
const base = { scope: "tradeSettlement", teaching: true, language: "zh" } as const;

type Allocation = TradeSettlementContext["allocations"][number];
const settled = (gross: string, net: string, tax: string): Allocation => ({
  gross,
  net,
  tax,
  discount: "0.00",
  cash: gross,
  discountAvailable: false,
  takeDiscount: false,
  settledGross: gross,
  remainingGross: "0.00",
});

export const fullWithDiscount: TradeSettlementContext = {
  ...base,
  side: "AR",
  currency: "CNY",
  accountingDate: "2026-02-10",
  itemCount: 1,
  gross: "1130.00",
  cash: "1110.00",
  discount: "20.00",
  allocations: [
    {
      ...settled("1130.00", "1000.00", "130.00"),
      discount: "20.00",
      cash: "1110.00",
      discountAvailable: true,
      takeDiscount: true,
    },
  ],
};

export const partial: TradeSettlementContext = {
  ...base,
  side: "AP",
  currency: "CNY",
  accountingDate: "2026-02-10",
  itemCount: 2,
  gross: "1695.00",
  cash: "1695.00",
  discount: "0.00",
  allocations: [
    settled("1130.00", "1000.00", "130.00"),
    { ...settled("565.00", "500.00", "65.00"), settledGross: "565.00", remainingGross: "565.00" },
  ],
};

const foreign = (side: "AP" | "AR", effect: "gain" | "loss"): TradeSettlementContext => ({
  ...base,
  side,
  currency: "USD",
  accountingDate: "2026-02-10",
  itemCount: 1,
  gross: "1000.00",
  cash: "1000.00",
  discount: "0.00",
  allocations: [settled("1000.00", "1000.00", "0.00")],
  fx: { rate: "7.20000000", accountingCurrency: "CNY", realized: "120.00", realizedEffect: effect },
});
export const foreignPayment = foreign("AP", "loss");
export const foreignReceipt = foreign("AR", "gain");

const widest: TradeSettlementContext = {
  ...base,
  side: "AP",
  currency: "USD",
  accountingDate: "2026-12-31",
  itemCount: 100,
  gross: total,
  cash: total,
  discount: total,
  allocations: Array.from({ length: 10 }, () => ({
    gross: amount,
    net: amount,
    tax: amount,
    discount: amount,
    cash: amount,
    discountAvailable: true,
    takeDiscount: true,
    settledGross: amount,
    remainingGross: amount,
  })),
  fx: {
    rate: "99999999.99999999",
    accountingCurrency: "CNY",
    realized: total,
    realizedEffect: "loss",
  },
};

export const tradeSettlementAnswerCases: readonly AnswerCase[] = [
  { name: "tradeSettlement full with discount", context: fullWithDiscount },
  { name: "tradeSettlement partial", context: partial },
  { name: "tradeSettlement foreign payment", context: foreignPayment },
  { name: "tradeSettlement foreign receipt", context: foreignReceipt },
  { name: "tradeSettlement widest foreign, 10 of 100 items", context: widest },
];
