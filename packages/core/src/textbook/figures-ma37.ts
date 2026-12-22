// FAMA-81 (D1319): MA-37's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ShortTermFinancingScenario } from "./short-term-financing-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-37: the figures the ✦ demo answer quotes, in the answer's order. */
export function ma37Figures({ expected }: ShortTermFinancingScenario): TextbookFigure[] {
  return [
    { key: "forgoCost", value: expected.forgoCost },
    { key: "usableShare", value: expected.usableShare },
    { key: "effectiveLoanRate", value: expected.effectiveLoanRate },
  ];
}
