import type { ErrorCorrectionClaims } from "@erp/core/application";

// FAMA-67 (D1263, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from error-correction-claim-text.ts so the tests check the words
// independently. The teaching says “重要的前期差错追溯重述” and "restated retrospectively", so the
// method is matched by its full verdict.
const figure = String.raw`[\d,.\u2212]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  method: {
    retrospective_restatement: pattern(
      "该前期差错重要，采用追溯重述法|The prior-period error is material, so it is restated retrospectively",
    ),
    current_period: pattern(
      "该前期差错不重要，不追溯重述，直接计入本期损益|The prior-period error is immaterial, so it is not restated retrospectively",
    ),
  },
  effect: {
    profit_overstated: pattern(
      "应确认的费用比原已确认的多 {n}，前期利润多计 {n}|The correct expense exceeds the recorded expense by {n}, so the prior period's profit before tax was overstated",
    ),
    profit_understated: pattern(
      "原已确认的费用比应确认的多 {n}，前期利润少计 {n}|The recorded expense exceeds the correct expense by {n}, so the prior period's profit before tax was understated",
    ),
    none: pattern(
      "原已确认的费用等于应确认的费用，没有需要更正的金额|The recorded expense equals the correct expense, so there is no amount to correct",
    ),
  },
} as const;

/** The changes sentence of each method: opening retained earnings, or this period only. */
export const changes = {
  retrospective_restatement: /年初未分配利润调减 |the opening undistributed profit by /u,
  current_period: /本期所得税费用调减|This period's income tax expense decreases by/u,
} as const;

/** The sentences to say for `claims`, and every other value's sentence not to. */
export function claimExpectations({ method, effect }: ErrorCorrectionClaims) {
  const said: RegExp[] = [
    claimPatterns.method[method],
    claimPatterns.effect[effect],
    changes[method],
  ];
  const every = [
    ...Object.values(claimPatterns.method),
    ...Object.values(claimPatterns.effect),
    ...Object.values(changes),
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
