import type { SalesMixClaims } from "@erp/core/application";
import { type SalesMixSampleInputs, ma22Contrasts, ma22SalesMix } from "@erp/core/textbook";

// FAMA-53 (D1174 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence, written here rather than taken from sales-mix-claim-text.ts so the tests check the
// words independently. Values that say nothing are null. The demo, HTTP and page tests check that
// each case says its own value's sentence and no other value's, against the task book's
// hand-written claims.

type Values = Omit<SalesMixClaims, "zeroMarginProducts" | "negativeMarginProducts">;
type Patterns = { [Key in keyof Values]: Record<Values[Key], RegExp | null> };

export const claimPatterns: Patterns = {
  breakEven: {
    positive: /的销售组合，卖出|With the sales mix/u,
    zeroFixed: /卖出即有利润|any sale makes a profit/u,
    flatLoss: /卖多少都亏损固定成本|the loss is the fixed costs/u,
    growingLoss: /卖得越多亏得越多|the more is sold the bigger the loss/u,
    everyVolume: /任何销量都保本|every volume breaks even/u,
    onlyAtZero: /只有不卖时保本|only selling nothing breaks even/u,
  },
  margins: {
    allPositive: null,
    someZero: /的单位边际贡献为 0，|a unit contribution of 0/u,
    someNegative: /的单位边际贡献为负|a negative unit contribution/u,
  },
  ratio: {
    shown: null,
    roundsToZero: /不足 0\.005%|under 0\.005%/u,
    notApplicable: null,
  },
  target: {
    notEntered: null,
    entered: /实现目标利润|A target profit of/u,
    equalsBreakEven: /与保本条件相同|same condition as break-even/u,
    unreachable: /无法实现|cannot be reached/u,
  },
};

const NO_BREAK_EVEN_NONSENSE = /保本点为负|无穷大|negative break-even|infinit/iu;
const TARGET_VOLUME = /需卖出|needs [\d.,-]+ mix units/u;

/** The task book's "不说" column: words a value's case must not contain beyond other values. */
export function forbiddenFor(claims: SalesMixClaims): RegExp[] {
  const forbidden: RegExp[] = [];
  const { breakEven, margins, ratio, target } = claims;
  if (breakEven === "positive") forbidden.push(/各产品分别保本|each product breaks even/u);
  if (breakEven === "flatLoss" || breakEven === "everyVolume")
    forbidden.push(/越卖越亏|the bigger the loss/u);
  if (breakEven === "flatLoss" || breakEven === "growingLoss")
    forbidden.push(NO_BREAK_EVEN_NONSENSE);
  if (breakEven === "everyVolume") forbidden.push(/保本量为 0|break-even volume is 0/u);
  if (breakEven === "onlyAtZero") forbidden.push(/没有保本点|no break-even point/u);
  if (margins === "someNegative") forbidden.push(/停产|should be dropped|stop making/u);
  if (ratio === "roundsToZero") forbidden.push(/边际贡献率为 0[^.]|ratio is 0[^.]/u);
  if (target === "equalsBreakEven" || target === "unreachable") forbidden.push(TARGET_VOLUME);
  if (target === "unreachable") forbidden.push(/越接近目标|closer to the target/u);
  if (target === "notEntered") forbidden.push(/目标利润|target profit/iu);
  return forbidden;
}

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to say. */
export function claimExpectations(claims: SalesMixClaims) {
  const keys = Object.keys(claimPatterns) as (keyof Values)[];
  const table = (key: keyof Values): Record<string, RegExp | null> => claimPatterns[key];
  const said = keys.map((key) => table(key)[claims[key]]).filter((pattern) => pattern !== null);
  const unsaid = keys.flatMap((key) =>
    Object.entries(table(key))
      .filter(([value, pattern]) => value !== claims[key] && pattern !== null)
      .map(([, pattern]) => pattern as RegExp),
  );
  return { said, unsaid: [...unsaid, ...forbiddenFor(claims)] };
}

type ClaimCase = [name: string, inputs: SalesMixSampleInputs, claims: SalesMixClaims];

/** The sample and every contrast, each with the claims the task book gives it by hand. */
export const claimCases: ClaimCase[] = [
  ["case 1 (sample)", ma22SalesMix.inputs, ma22SalesMix.expected.claims],
  ...Object.entries(ma22Contrasts).map(
    ([name, { inputs, expected }]): ClaimCase => [name, inputs, expected.claims],
  ),
];
