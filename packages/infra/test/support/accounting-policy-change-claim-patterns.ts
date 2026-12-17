import type { AccountingPolicyChangeClaims } from "@erp/core/application";

// FAMA-69 (D1271, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from accounting-policy-change-claim-text.ts so the tests check the words
// independently. The teaching says “时采用追溯调整法，否则采用未来适用法” and "Retrospective if
// …, otherwise prospective", so a method is matched by its verdict up to the colon.
const figure = String.raw`[\d,.\u2212]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  method: {
    retrospective_application: pattern(
      "能切实可行地确定，采用追溯调整法：|so the change is applied retrospectively:",
    ),
    prospective_application: pattern(
      "不能切实可行地确定，采用未来适用法：|so the change is applied prospectively:",
    ),
  },
  cumulative: {
    increase: pattern(
      "累积影响数（税后）为 {n}，本年年初留存收益调增|The cumulative effect after tax is {n}, raising opening retained earnings",
    ),
    decrease: pattern(
      "累积影响数（税后）为减少 {n}，本年年初留存收益调减|The cumulative effect after tax is a reduction of {n}, lowering opening retained earnings",
    ),
    none: pattern(
      "累积影响数为 0\\.00，年初留存收益不调整|The cumulative effect is 0\\.00; opening retained earnings are not adjusted",
    ),
    not_determined: pattern("以前各年的差异不追溯|Earlier years' differences are not carried back"),
  },
  current: {
    increase: pattern(
      "本年税前利润增加 {n}，所得税费用增加 {n}，净利润增加 {n}|This year profit before tax rises by {n}, tax expense by {n} and net profit by {n}",
    ),
    decrease: pattern(
      "本年税前利润减少 {n}，所得税费用减少 {n}，净利润减少 {n}|This year profit before tax falls by {n}, tax expense by {n} and net profit by {n}",
    ),
    none: pattern("本年净利润不受影响|This year's net profit is unaffected"),
  },
} as const;

/** The demo's tax-effects sentence: only a retrospective application reads out T0 and T1. */
export const changes = {
  retrospective_application: /所得税影响：上年以前各年 |Tax effect: earlier years /u,
} as const;

/** The sentences to say for `claims`, and every other value's sentence not to. */
export function claimExpectations({ method, cumulative, current }: AccountingPolicyChangeClaims) {
  const claimed: RegExp[] = [
    claimPatterns.method[method],
    claimPatterns.cumulative[cumulative],
    claimPatterns.current[current],
  ];
  const said = method === "retrospective_application" ? [...claimed, changes[method]] : claimed;
  const every = [
    ...Object.values(claimPatterns.method),
    ...Object.values(claimPatterns.cumulative),
    ...Object.values(claimPatterns.current),
    ...Object.values(changes),
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
