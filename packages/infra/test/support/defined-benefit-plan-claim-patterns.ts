import type { DefinedBenefitPlanContextResult } from "@erp/core/application";

// FAMA-84 (D1326, S63 rule 31): one pattern per claim value and per wording of each
// remeasurement part ({OB} the obligation, {AS} the assets), matching Chinese and English by a
// whole phrase (#947: never words the teaching paragraph also holds), written here rather than
// taken from defined-benefit-plan-claim-text.ts so the tests check the words independently.
// Every figure is unsigned: the instruction quotes it unformatted, the demo answer grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const remeasurementPatterns = {
  loss: pattern(
    "重新计量为损失 {n}，计入其他综合收益，以后不转入损益：|Remeasurements are a loss of {n}, in other comprehensive income and never reclassified: ",
  ),
  gain: pattern(
    "重新计量为利得 {n}，计入其他综合收益，以后不转入损益：|Remeasurements are a gain of {n}, in other comprehensive income and never reclassified: ",
  ),
  none: pattern(
    "重新计量合计为 0\\.00，其他综合收益不变：|Remeasurements net to 0\\.00, so other comprehensive income is unchanged: ",
  ),
} as const;

export const obligationPatterns = {
  up: pattern("义务的精算损失 {n}|an actuarial loss of {n} on the obligation"),
  down: pattern("义务的精算利得 {n}|an actuarial gain of {n} on the obligation"),
  zero: pattern("义务没有精算利得或损失|no actuarial gain or loss on the obligation"),
} as const;

export const assetPatterns = {
  up: pattern("计划资产回报比利息收入多 {n}|plan assets returned {n} more than interest income"),
  down: pattern("计划资产回报比利息收入少 {n}|plan assets returned {n} less than interest income"),
  zero: pattern("计划资产回报等于利息收入|plan assets returned exactly interest income"),
} as const;

type Direction = keyof typeof obligationPatterns;
const direction = (amount: string): Direction =>
  amount.startsWith("-") ? "down" : /^0(?:\.0+)?$/u.test(amount) ? "zero" : "up";

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The phrases to say for `result`, and every other one not to. */
export function claimExpectations(result: DefinedBenefitPlanContextResult) {
  const said = [
    remeasurementPatterns[result.claims.remeasurement],
    obligationPatterns[direction(result.actuarialLoss)],
    assetPatterns[direction(result.returnExcludingInterest)],
  ];
  const [claim, obligation, assets] = said;
  return {
    said,
    unsaid: [
      ...others(remeasurementPatterns, claim),
      ...others(obligationPatterns, obligation),
      ...others(assetPatterns, assets),
    ],
  };
}
