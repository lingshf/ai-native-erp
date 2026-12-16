import type { SubsequentEventsClaims } from "@erp/core/application";

// FAMA-66 (D1261, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from subsequent-events-claim-text.ts so the tests check the words
// independently. The teaching says “看资产负债表日是否已存在该状况” and "whether the condition
// existed at the reporting date", so the classification is matched by its full verdict.
const figure = String.raw`[\d,.\u2212]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  classification: {
    adjusting: pattern(
      "资产负债表日已存在该状况，属于调整事项，调整报告年度报表|The condition existed at the reporting date, so this is an adjusting event",
    ),
    non_adjusting: pattern(
      "资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露|The condition did not exist at the reporting date, so this is a non-adjusting event",
    ),
  },
  effect: {
    loss_increase: pattern(
      "判决额高于已确认的预计负债，报告年度损失调增 {n}|The settlement exceeds the provision, so the reporting year's loss increases by {n}",
    ),
    loss_decrease: pattern(
      "判决额低于已确认的预计负债，报告年度损失调减 {n}|The settlement is below the provision, so the reporting year's loss decreases by {n}",
    ),
    none: pattern(
      "判决额等于已确认的预计负债，报告年度损益不调整|The settlement equals the provision, so the reporting year's profit is not adjusted",
    ),
  },
} as const;

/** The T/N/R/U sentence, said only for an adjusting event. */
export const changes = /所得税费用调减|Income tax expense decreases by/u;

/** The sentences to say for `claims`, and every other value's sentence not to. */
export function claimExpectations({ classification, effect }: SubsequentEventsClaims) {
  const adjusting = classification === "adjusting";
  const said: RegExp[] = [claimPatterns.classification[classification]];
  if (adjusting) said.push(claimPatterns.effect[effect], changes);
  const every = [
    ...Object.values(claimPatterns.classification),
    ...Object.values(claimPatterns.effect),
    changes,
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
