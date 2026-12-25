// FAMA-98 (D1364): FA-48's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SignificantFinancingScenario } from "./significant-financing-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-48: the figures the ✦ demo answer quotes, in its order: the first and last years' interest,
 * the transaction price and the financing component.
 */
export function fa48Figures({ expected }: SignificantFinancingScenario): TextbookFigure[] {
  const first = expected.schedule.at(0);
  const last = expected.schedule.at(-1);
  if (!first || !last) throw new TypeError("FA-48's sample lists table 2");
  return [
    { key: "firstYearInterest", value: first.interest },
    { key: "lastYearInterest", value: last.interest },
    { key: "transactionPrice", value: expected.transactionPrice },
    { key: "financingComponent", value: expected.financingComponent },
  ];
}
