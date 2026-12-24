// FAMA-97 (D1362): MA-45's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { TextbookFigure } from "./types.ts";
import type { UnequalLifeProjectsScenario } from "./unequal-life-projects-types.ts";

/** MA-45: the figures the ✦ demo answer's method and closing sentences quote, in their order. */
export function ma45Figures({ expected }: UnequalLifeProjectsScenario): TextbookFigure[] {
  const { projectA: a, projectB: b } = expected;
  return [
    { key: "annuityFactorA", value: a.annuityFactor },
    { key: "annuityFactorB", value: b.annuityFactor },
    { key: "netPresentValueA", value: a.netPresentValue },
    { key: "netPresentValueB", value: b.netPresentValue },
    { key: "equivalentAnnuityA", value: a.equivalentAnnuity },
    { key: "equivalentAnnuityB", value: b.equivalentAnnuity },
    { key: "commonPeriodValueA", value: a.commonPeriodValue },
    { key: "commonPeriodValueB", value: b.commonPeriodValue },
  ];
}
