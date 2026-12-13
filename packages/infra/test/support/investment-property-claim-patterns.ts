import type { InvestmentPropertyClaims } from "@erp/core/application";
import {
  fa27Contrasts,
  fa27InvestmentProperty,
  type InvestmentPropertySampleInputs,
} from "@erp/core/textbook";

// FAMA-54 (D1183 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947), written here rather than taken from
// investment-property-claim-text.ts so the tests check the words independently. A fall of `none`
// says nothing and is null. The demo, HTTP and page tests check that each case says its own
// value's sentence and no other value's.

type Key = "cumulative" | "fvLoss";
type Patterns = { [K in Key]: Record<InvestmentPropertyClaims[K], RegExp | null> };

export const claimPatterns: Patterns = {
  cumulative: {
    fvHigher:
      /比成本模式多 \S+，正好是公允价值|more into profit or loss than the cost model: exactly fair value/u,
    fvLower:
      /比成本模式少 \S+，正好是成本模式账面价值|less into profit or loss than the cost model: exactly cost-model/u,
    equal: /两种模式累计计入损益的金额相同|both models have put the same total/u,
  },
  fvLoss: {
    none: null,
    some: /第 \d+ 年起有 \d+ 年公允价值下降|the fair value falls in \d+ years? from year \d+/u,
  },
};

/** The task book's "不说" column: words a value's case must not contain beyond other values. */
export function forbiddenFor(claims: InvestmentPropertyClaims): RegExp[] {
  const forbidden = [/公允价值模式利润更高|成本模式每年利润都更高|两种模式每年相同/u];
  if (claims.fvLoss === "none") forbidden.push(/公允价值下降|fair value falls/u);
  if (claims.fvLoss === "some")
    forbidden.push(/成本模式也确认这部分损失|需要计提减值|损益一定低于成本模式/u);
  return forbidden;
}

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to say. */
export function claimExpectations(claims: InvestmentPropertyClaims) {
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

type ClaimCase = [
  name: string,
  inputs: InvestmentPropertySampleInputs,
  claims: InvestmentPropertyClaims,
];

/** The sample and every contrast, each with the claims the task book gives it by hand. */
export const claimCases: ClaimCase[] = [
  ["case 1 (sample)", fa27InvestmentProperty.inputs, fa27InvestmentProperty.expected.claims],
  ...Object.entries(fa27Contrasts).map(
    ([name, { inputs, expected }]): ClaimCase => [name, inputs, expected.claims],
  ),
];
