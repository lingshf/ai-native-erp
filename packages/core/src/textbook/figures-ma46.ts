// FAMA-99 (D1365): MA-46's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { CapitalStructureScenario } from "./capital-structure-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-46: the figures the ✦ demo answer's method, claim and closing sentences quote, in order. */
export function ma46Figures({ expected }: CapitalStructureScenario): TextbookFigure[] {
  const { plan1, plan2, plan3 } = expected;
  return [
    { key: "enterpriseValue1", value: plan1.enterpriseValue },
    { key: "enterpriseValue2", value: plan2.enterpriseValue },
    { key: "enterpriseValue3", value: plan3.enterpriseValue },
    { key: "weightedAverageCost1", value: plan1.weightedAverageCost },
    { key: "weightedAverageCost2", value: plan2.weightedAverageCost },
    { key: "weightedAverageCost3", value: plan3.weightedAverageCost },
    { key: "leverageGain", value: expected.leverageGain },
    { key: "afterTaxEbit", value: expected.afterTaxEbit },
  ];
}
