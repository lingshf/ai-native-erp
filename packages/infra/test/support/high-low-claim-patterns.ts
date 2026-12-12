import type { HighLowClaims } from "@erp/core/application";
import { type HighLowSampleInputs, ma21Contrasts, ma21HighLow } from "@erp/core/textbook";

// FAMA-51 (D1166 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence, written here rather than taken from high-low-claim-text.ts so the tests check the
// words independently. `notEntered` says nothing and is null. The demo, HTTP and page tests check
// that each case says its own value's sentence and no other value's, against the task book's
// hand-written claims.

type Patterns = { [Key in keyof HighLowClaims]: Record<HighLowClaims[Key], RegExp | null> };

export const claimPatterns: Patterns = {
  variable: {
    positive: /成本增加 -?\d|adds \d[\d.,]* to cost/u,
    positiveRoundsToZero: /成本略有增加|adds slightly to cost/u,
    zero: /高低两期成本相同|periods cost the same/u,
    negativeRoundsToZero: /成本略低|costs slightly less/u,
    negative: /成本反而低|higher activity costs less/u,
  },
  fixed: {
    positive: /固定部分为 \d|The fixed part is \d/u,
    positiveRoundsToZero: /固定部分为正但|fixed part is positive but/u,
    zero: /固定部分恰好为 0|fixed part is exactly 0/u,
    negativeRoundsToZero: /固定部分为负但|fixed part is negative but/u,
    negative: /固定部分为负，|fixed part is negative:/u,
  },
  extremes: {
    same: /也是成本最高、最低的两期|also those of highest and lowest cost/u,
    different: /高低点按业务量选取|chosen by activity/u,
  },
  prediction: {
    notEntered: null,
    withinRange: /预测业务量在观测范围|forecast activity is within/u,
    outsideRange: /超出观测范围|outside the observed range/u,
  },
};

/** The task book's "不说" column: words a value's case must not contain beyond other values. */
export function forbiddenFor(claims: HighLowClaims): RegExp[] {
  const forbidden: RegExp[] = [];
  if (claims.variable.endsWith("RoundsToZero"))
    forbidden.push(/增加 0\.0000|减少 0\.0000|不随业务量变动|adds 0\.0000|does not vary/u);
  if (claims.variable === "zero") forbidden.push(/这是固定成本|is a fixed cost/u);
  if (claims.variable === "negative") forbidden.push(/节约成本|saves cost/u);
  if (claims.fixed !== "zero" || claims.variable === "zero")
    forbidden.push(/纯变动成本|purely variable/u);
  if (claims.fixed.startsWith("positive")) forbidden.push(/没有固定成本|no fixed cost/u);
  if (claims.fixed.endsWith("RoundsToZero"))
    forbidden.push(/固定部分为 0\.00|fixed part is 0\.00/u);
  if (claims.fixed === "negative") forbidden.push(/负的固定成本|negative fixed cost/u);
  if (claims.extremes === "different") forbidden.push(/按成本选|chosen by cost/u);
  if (claims.prediction === "notEntered") forbidden.push(/预测业务量|forecast activity/u);
  return forbidden;
}

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to say. */
export function claimExpectations(claims: HighLowClaims) {
  const keys = Object.keys(claimPatterns) as (keyof HighLowClaims)[];
  const table = (key: keyof HighLowClaims): Record<string, RegExp | null> => claimPatterns[key];
  const bothZero = claims.variable === "zero" && claims.fixed === "zero";
  const own = (key: keyof HighLowClaims) =>
    bothZero && key !== "extremes" && key !== "prediction" ? null : table(key)[claims[key]];
  const said = keys.map(own).filter((pattern) => pattern !== null);
  if (bothZero) said.push(/两期成本都为 0|Both periods cost 0/u);
  const unsaid = keys.flatMap((key) =>
    Object.entries(table(key))
      .filter(
        ([value, pattern]) => (value !== claims[key] || own(key) === null) && pattern !== null,
      )
      .map(([, pattern]) => pattern as RegExp),
  );
  return { said, unsaid: [...unsaid, ...forbiddenFor(claims)] };
}

type ClaimCase = [name: string, inputs: HighLowSampleInputs, claims: HighLowClaims];

/** The sample and every contrast, each with the claims the task book gives it by hand. */
export const claimCases: ClaimCase[] = [
  ["case 1 (sample)", ma21HighLow.inputs, ma21HighLow.expected.claims],
  ...Object.entries(ma21Contrasts).map(
    ([name, { inputs, expected }]): ClaimCase => [name, inputs, expected.claims],
  ),
];
