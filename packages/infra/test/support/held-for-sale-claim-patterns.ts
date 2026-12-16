import type { HeldForSaleClaims } from "@erp/core/application";

// FAMA-64 (D1256, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from held-for-sale-claim-text.ts so the tests check the words independently.
// The principle itself says 转回 and "is reversed only up to", so a reversal is matched only with
// its amount: 转回 followed by a figure, or a figure followed by "is reversed".
export const claimPatterns = {
  classification: {
    impaired:
      /划分为持有待售时减记 [\d,.]+，确认资产减值损失|At classification it is written down by [\d,.]+, an impairment loss/u,
    none: /划分时账面价值不高于公允价值减去出售费用后的净额，不减记|At classification the carrying amount is not above fair value less costs to sell; no write-down/u,
  },
  remeasurement: {
    impairment:
      /资产负债表日继续减记 [\d,.]+，确认资产减值损失|At the reporting date it is written down by a further [\d,.]+/u,
    reversal:
      /在划分后确认的减值内转回 [\d,.]+，计入当期损益|[\d,.]+ is reversed within the impairment recognised since classification, through profit or loss/u,
    capped:
      /账面价值以划分时的 [\d,.]+ 为限，净额增加中 [\d,.]+ 不确认|The carrying amount is capped at [\d,.]+, its amount at classification; [\d,.]+ of the increase is not recognised/u,
    none: /资产负债表日净额等于账面价值，不调整|At the reporting date the net amount equals the carrying amount; no adjustment/u,
  },
  /** Said before the capped sentence when part of the increase is reversed (impaired only). */
  cappedReversal:
    /在划分后确认的减值内转回 [\d,.]+；|[\d,.]+ is reversed within the impairment since classification\. /u,
} as const;

/** Any reversal with an amount, which only `reversal` and an impaired `capped` may say. */
export const anyReversal = /转回 \d|\d is reversed/u;

/** The sentences to say for `claims`, and every other value's sentence not to. */
export function claimExpectations({ classification, remeasurement }: HeldForSaleClaims) {
  const said: RegExp[] = [
    claimPatterns.classification[classification],
    claimPatterns.remeasurement[remeasurement],
  ];
  const reverses =
    remeasurement === "reversal" || (remeasurement === "capped" && classification === "impaired");
  if (remeasurement === "capped" && reverses) said.push(claimPatterns.cappedReversal);
  const every = [
    ...Object.values(claimPatterns.classification),
    ...Object.values(claimPatterns.remeasurement),
    claimPatterns.cappedReversal,
  ];
  const unsaid = every.filter((pattern) => !said.includes(pattern));
  if (!reverses) unsaid.push(anyReversal);
  return { said, unsaid };
}
