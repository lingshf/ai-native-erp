// FAMA-96 (D1361): FA-47's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ContractCostsScenario } from "./contract-costs-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-47: the figures the ✦ demo answer quotes, in its order: the monthly amortisation of the cost
 * to obtain, the carrying total, the difference, the impairment and the carrying amount after it.
 */
export function fa47Figures({ expected }: ContractCostsScenario): TextbookFigure[] {
  return [
    { key: "monthlyToObtain", value: expected.monthlyToObtain },
    { key: "carryingTotal", value: expected.carryingTotal },
    { key: "difference", value: expected.difference },
    { key: "impairmentLoss", value: expected.impairmentLoss },
    { key: "carryingAfter", value: expected.carryingAfter },
  ];
}
