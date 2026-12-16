import type { DividendPolicyClaims } from "@erp/core/application";

// FAMA-68 (D1265, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from dividend-policy-claim-text.ts so the tests check the words
// independently. `none` has two sentences: with new equity to raise (`short`) or without
// (`exact`).
const figure = String.raw`[\d,.\u2212]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  residual: {
    pays: pattern(
      "本年净利润高于投资所需权益资金 {n}，按剩余股利政策先满足投资需要|Net income exceeds the equity the investment needs \\({n}\\), so the residual policy funds",
    ),
    short: pattern(
      "还需外部权益筹资 {n}|so the residual policy pays no dividend and {n} of new equity must be raised",
    ),
    exact: pattern("也无需外部权益筹资|no new equity is needed"),
  },
  comparison: {
    residual_higher: pattern("；剩余股利政策的股利多 {n}|; the residual policy pays {n} more"),
    fixed_higher: pattern(
      "；固定股利支付率政策的股利多 {n}|; the fixed payout policy pays {n} more",
    ),
    equal: pattern("两种政策的股利相同|both policies pay the same dividend"),
  },
} as const;

type ResidualSentence = keyof typeof claimPatterns.residual;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations(
  { residual, comparison }: DividendPolicyClaims,
  raisesEquity: boolean,
) {
  const sentence: ResidualSentence =
    residual === "pays" ? "pays" : raisesEquity ? "short" : "exact";
  const said: RegExp[] = [claimPatterns.residual[sentence], claimPatterns.comparison[comparison]];
  const every = [
    ...Object.values(claimPatterns.residual),
    ...Object.values(claimPatterns.comparison),
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
