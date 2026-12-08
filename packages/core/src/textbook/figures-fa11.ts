// FAMA-28 (D1025): FA-11's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { DeferredTaxScenario } from "./deferred-tax-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-11: the taxable income, the current and deferred tax, the expense and the net profit. */
export function fa11Figures({ expected }: DeferredTaxScenario): TextbookFigure[] {
  return [
    { key: "taxableIncome", value: expected.taxableIncome },
    { key: "currentTax", value: expected.currentTax },
    { key: "deferredTax", value: expected.deferredTax },
    { key: "incomeTaxExpense", value: expected.incomeTaxExpense },
    { key: "netProfit", value: expected.netProfit },
  ];
}
