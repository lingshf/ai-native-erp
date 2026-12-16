import type { NonmonetaryExchangeClaims } from "@erp/core/application";

// FAMA-62 (D1240, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from nonmonetary-exchange-claim-text.ts so the tests check the words
// independently. At carrying amount the basis sentence itself says no gain or loss, so no
// gain-or-loss sentence is said at all.
export const claimPatterns = {
  basis: {
    fairValue: /以公允价值为基础计量：换入资产成本 = |it is measured at fair value: the cost/u,
    carryingAmount:
      /以账面价值为基础计量，换入资产成本 = |It is measured at carrying amount: the cost/u,
  },
  gainLoss: {
    gain: /公允价值高于账面价值，差额 [\d,.]+ 贷记资产处置损益|above the carrying amount; the [\d,.]+ difference is credited/u,
    loss: /公允价值低于账面价值，差额 [\d,.]+ 借记资产处置损益|below the carrying amount; the [\d,.]+ difference is debited/u,
    none: /公允价值等于账面价值，不确认损益|The fair value equals the carrying amount; no gain/u,
  },
} as const;

/** The sentences to say for `claims`, and every other value's sentence not to. */
export function claimExpectations({ basis, gainLoss }: NonmonetaryExchangeClaims) {
  const said = [claimPatterns.basis[basis]];
  if (basis === "fairValue") said.push(claimPatterns.gainLoss[gainLoss]);
  const every = [...Object.values(claimPatterns.basis), ...Object.values(claimPatterns.gainLoss)];
  return { said, unsaid: every.filter((pattern) => !said.includes(pattern)) };
}
