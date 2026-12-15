import type { DebtRestructuringClaims } from "@erp/core/application";

// FAMA-59 (D1225, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from debt-restructuring-claim-text.ts so the tests check the words
// independently. The demo, HTTP and page tests check each case says its own value's sentence only.
export const claimPatterns = {
  creditor: {
    loss: /公允价值低于账面价值，差额 [\d,.]+ 借记投资收益|fair value is below its carrying amount; the [\d,.]+ difference is debited/u,
    none: /公允价值等于账面价值，不确认投资收益|fair value equals its carrying amount; no investment income/u,
    gain: /公允价值高于账面价值，差额 [\d,.]+ 贷记投资收益|fair value is above its carrying amount; the [\d,.]+ difference is credited/u,
  },
  debtor: {
    gain: /债务账面价值与\S+的差额 [\d,.]+ 贷记|difference between the debt's carrying amount and [^.]+ is credited/u,
    none: /债务账面价值与\S+的差额为零，不确认损益|The debt's carrying amount equals [^;]+; no gain or loss/u,
    loss: /债务账面价值与\S+的差额 [\d,.]+ 借记|difference between the debt's carrying amount and [^.]+ is debited/u,
  },
} as const satisfies {
  [K in keyof DebtRestructuringClaims]: Record<DebtRestructuringClaims[K], RegExp>;
};

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to. */
export function claimExpectations(claims: DebtRestructuringClaims) {
  const keys = Object.keys(claimPatterns) as (keyof DebtRestructuringClaims)[];
  const table = (key: keyof DebtRestructuringClaims): Record<string, RegExp> => claimPatterns[key];
  return {
    said: keys.map((key) => table(key)[claims[key]] as RegExp),
    unsaid: keys.flatMap((key) =>
      Object.entries(table(key))
        .filter(([value]) => value !== claims[key])
        .map(([, pattern]) => pattern),
    ),
  };
}
