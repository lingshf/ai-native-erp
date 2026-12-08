// FAMA-31 (D1046): FA-13's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ConsolidationScenario } from "./consolidation-elimination-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-13: the goodwill, the ending non-controlling interest and the consolidated net income split. */
export function fa13Figures({ expected }: ConsolidationScenario): TextbookFigure[] {
  return [
    { key: "goodwill", value: expected.goodwill },
    { key: "nciEnding", value: expected.nciEnding },
    { key: "consolidatedNetIncome", value: expected.consolidatedNetIncome },
    { key: "attributableToParent", value: expected.attributableToParent },
  ];
}
