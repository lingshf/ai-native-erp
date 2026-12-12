import type { GovernmentGrantClaims } from "@erp/core/application";
import {
  fa26Contrasts,
  fa26GovernmentGrant,
  type GovernmentGrantSampleInputs,
} from "@erp/core/textbook";

// FAMA-52 (D1173 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence, written here rather than taken from government-grant-claim-text.ts so the tests check
// the words independently. A gross net of `none` says nothing and is null. The demo, HTTP and page
// tests check that each case says its own value's sentence and no other value's.

type Key = "effect" | "coverage" | "grossNegative";
type Patterns = { [K in Key]: Record<GovernmentGrantClaims[K], RegExp | null> };

export const claimPatterns: Patterns = {
  effect: {
    sameEveryYear: /每年计入损益的金额相同|put the same amount into profit or loss every year/u,
    roundingOnly:
      /按分舍入，第 \d+ 年起有 \d+ 年相差|rounded to the cent, they differ in \d+ years?/u,
  },
  coverage: {
    partial: /净额法按扣除补助后的 \S+ 计提折旧|The net method depreciates the \S+ left/u,
    full: /补助覆盖全部应折旧金额|The grant covers the whole depreciable amount/u,
  },
  grossNegative: {
    none: null,
    rounding: /摊销比折旧多 0\.01 元|releases 0\.01 more than it depreciates/u,
  },
};

/** The task book's "不说" column: words a value's case must not contain beyond other values. */
export function forbiddenFor(claims: GovernmentGrantClaims): RegExp[] {
  const forbidden = [/补助使利润增加|grant increases profit/u];
  if (claims.effect === "roundingOnly") forbidden.push(/两种方法每年相同|the same every year/u);
  if (claims.coverage === "partial") forbidden.push(/不再计提折旧|no longer depreciated/u);
  if (claims.coverage === "full") forbidden.push(/资产账面为 0|carrying amount is 0/u);
  if (claims.grossNegative === "none") forbidden.push(/净影响为负|net effect is negative|−0\.01/u);
  return forbidden;
}

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to say. */
export function claimExpectations(claims: GovernmentGrantClaims) {
  const keys = Object.keys(claimPatterns) as Key[];
  const table = (key: Key): Record<string, RegExp | null> => claimPatterns[key];
  const said = keys.map((key) => table(key)[claims[key]]).filter((pattern) => pattern != null);
  const unsaid = keys.flatMap((key) =>
    Object.entries(table(key))
      .filter(([value, pattern]) => value !== claims[key] && pattern !== null)
      .map(([, pattern]) => pattern as RegExp),
  );
  return { said, unsaid: [...unsaid, ...forbiddenFor(claims)] };
}

type ClaimCase = [name: string, inputs: GovernmentGrantSampleInputs, claims: GovernmentGrantClaims];

/** The sample and every contrast, each with the claims the task book gives it by hand. */
export const claimCases: ClaimCase[] = [
  ["case 1 (sample)", fa26GovernmentGrant.inputs, fa26GovernmentGrant.expected.claims],
  ...Object.entries(fa26Contrasts).map(
    ([name, { inputs, expected }]): ClaimCase => [name, inputs, expected.claims],
  ),
];
