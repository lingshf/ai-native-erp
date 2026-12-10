// FAMA-42 (D1120): MA-17's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SupportAllocationScenario } from "./support-allocation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-17: workshop 1's amount by each method and the support costs every method allocates. */
export function ma17Figures({ expected }: SupportAllocationScenario): TextbookFigure[] {
  return [
    { key: "directP1", value: expected.direct[0] ?? "" },
    { key: "stepDownP1", value: expected.stepDown.totals[0] ?? "" },
    { key: "reciprocalP1", value: expected.reciprocal.totals[0] ?? "" },
    { key: "costTotal", value: expected.costTotal },
  ];
}
