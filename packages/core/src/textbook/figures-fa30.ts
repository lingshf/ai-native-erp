// FAMA-59 (D1225): FA-30's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { DebtRestructuringScenario } from "./debt-restructuring-types.ts";
import type { TextbookFigure } from "./types.ts";

const unsigned = (amount: string) => amount.replace(/^-/u, "");

/** FA-30: the creditor's cost and loss and the debtor's gain the ✦ demo answer quotes. */
export function fa30Figures({ expected }: DebtRestructuringScenario): TextbookFigure[] {
  return [
    { key: "creditorCost", value: expected.creditor.cost },
    { key: "creditorLoss", value: unsigned(expected.creditor.gain) },
    { key: "debtorGain", value: expected.debtor.gain },
  ];
}
