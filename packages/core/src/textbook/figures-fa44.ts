// FAMA-90 (D1340): FA-44's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { VariableConsiderationScenario } from "./variable-consideration-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-44: the figures the ✦ demo answer quotes, in its order: the expected value, the most likely
 * amount, the chosen estimate, the amount included, the amount constrained, the transaction price
 * and the gap between the two methods.
 */
export function fa44Figures({ expected }: VariableConsiderationScenario): TextbookFigure[] {
  return [
    { key: "expectedValue", value: expected.expectedValue },
    { key: "mostLikely", value: expected.mostLikely },
    { key: "estimate", value: expected.estimate },
    { key: "included", value: expected.included },
    { key: "constrained", value: expected.constrained },
    { key: "transactionPrice", value: expected.transactionPrice },
    { key: "gap", value: expected.gap },
  ];
}
