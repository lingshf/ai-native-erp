import type { BorrowingCostsClaims } from "@erp/core/application";
import {
  type BorrowingCostsSampleInputs,
  fa25BorrowingCosts,
  fa25Contrasts,
} from "@erp/core/textbook";

// FAMA-50 (D1149 ③, S62 rule 31): one pattern per claim value, matching its Chinese and English
// sentence, written here rather than taken from borrowing-costs-claim-text.ts so the tests check
// the words independently. A value with nothing to say (`specific: present`, `notApplicable`) is
// null. The demo, HTTP and page tests check that each case says its own value's sentence and no
// other value's, against the task book's hand-written claims.

type Patterns = {
  [Key in keyof BorrowingCostsClaims]: Record<BorrowingCostsClaims[Key], RegExp | null>;
};

export const claimPatterns: Patterns = {
  suspension: {
    noneEntered: /未填写中断|No interruption is entered/u,
    normal: /属于正常中断|is a normal one/u,
    notLongEnough: /没有连续超过 3 个月|not more than three months in a row/u,
    suspended: /中断各月暂停资本化|capitalisation is suspended in its months/u,
  },
  period: {
    some: /本年资本化月份共 \d+ 个月|\d+ months of the year are capitalised/u,
    none: /本年没有资本化月份。|No month of the year is capitalised\./u,
  },
  specific: { present: null, absent: /没有专门借款|There is no specific borrowing/u },
  idle: {
    notApplicable: null,
    noCapitalisedMonths: /不计算闲置资金收益|no income on idle funds is calculated/u,
    noYield: /闲置资金收益率为 0|yield on idle funds is 0/u,
    noIdleFunds: /资金没有闲置|none of the specific borrowing's funds lay idle/u,
    positive: /有闲置专门借款资金|Idle specific funds in the capitalisation period/u,
  },
  specificAllocation: {
    notApplicable: null,
    noInterest: /专门借款利率为 0|specific borrowing's rate is 0/u,
    noCapitalisedMonths: /专门借款利息全部费用化|specific borrowing's interest is all expensed/u,
    all: /专门借款利息没有费用化部分|none of the specific borrowing's interest is expensed/u,
    partly: /个月的专门借款利息费用化|months outside the capitalisation period is expensed/u,
  },
  general: {
    noCapitalisedMonths: /一般借款利息全部费用化|general borrowings' interest is all expensed/u,
    noExcess: /累计支出未超过专门借款|did not go above the specific borrowing/u,
    noGeneralBorrowing: /没有一般借款占用|No general borrowing funds/u,
    noInterest: /一般借款利率均为 0|Every general borrowing's rate is 0/u,
    belowCap: /未超过一般借款利息|is below the general interest/u,
    atCap: /恰好等于一般借款利息|exactly equals the general interest/u,
    capped: /以实际利息为限|limited to the actual interest/u,
  },
};

/** The task book's "不说" column: words a value's case must not contain beyond other values. */
export function forbiddenFor(claims: BorrowingCostsClaims): RegExp[] {
  const forbidden: RegExp[] = [];
  if (claims.general !== "atCap") forbidden.push(/恰好|exactly equals/u);
  if (claims.idle === "noCapitalisedMonths" || claims.idle === "noYield")
    forbidden.push(/没有闲置资金|专门借款已用尽|no idle funds|used up/u);
  if (claims.idle === "positive") forbidden.push(/没有闲置收益|no income on idle/u);
  if (["noInterest", "noCapitalisedMonths"].includes(claims.specificAllocation))
    forbidden.push(/专门借款利息全部资本化|部分费用化|partly expensed/u);
  if (claims.general === "noGeneralBorrowing") forbidden.push(/自有资金|own funds/u);
  return forbidden;
}

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to say. */
export function claimExpectations(claims: BorrowingCostsClaims) {
  const keys = Object.keys(claimPatterns) as (keyof BorrowingCostsClaims)[];
  const table = (key: keyof BorrowingCostsClaims): Record<string, RegExp | null> =>
    claimPatterns[key];
  const said = keys.map((key) => table(key)[claims[key]]).filter((pattern) => pattern !== null);
  const unsaid = keys.flatMap((key) =>
    Object.entries(table(key))
      .filter(([value, pattern]) => value !== claims[key] && pattern !== null)
      .map(([, pattern]) => pattern as RegExp),
  );
  return { said, unsaid: [...unsaid, ...forbiddenFor(claims)] };
}

type ClaimCase = [name: string, inputs: BorrowingCostsSampleInputs, claims: BorrowingCostsClaims];

/** The sample and every contrast, each with the claims the task book gives it by hand. */
export const claimCases: ClaimCase[] = [
  ["case 1 (sample)", fa25BorrowingCosts.inputs, fa25BorrowingCosts.expected.claims],
  ...Object.entries(fa25Contrasts).map(
    ([name, { inputs, expected }]): ClaimCase => [name, inputs, expected.claims],
  ),
];
