import type { BorrowingCostsClaims } from "./borrowing-costs-claims.ts";

// FAMA-50 (D1149 ③, S62 rule 31): the words for each claim value, in Chinese and English. The
// page's notes, the demo answer and the Copilot instruction all take their sentences from here,
// chosen only by `result.claims`, so the three surfaces cannot say different things. A value
// with nothing to add (the period of a result with capitalised months, the idle income of a
// result without specific borrowing) says nothing.

export type ClaimLanguage = "zh" | "en";
/** The figures a claim sentence may quote: k and the idle income Y. */
export interface ClaimFigures {
  readonly capitalisedMonths: number;
  readonly idleIncome: string;
}
type Words = (figures: ClaimFigures) => string;
type Table<Key extends keyof BorrowingCostsClaims> = Record<
  BorrowingCostsClaims[Key],
  Words | null
>;
const say = (text: string) => () => text;

const zh = {
  suspension: {
    noneEntered: say("未填写中断，开始月至结束月各月都资本化。"),
    normal: say("中断属于正常中断，照常资本化。"),
    notLongEnough: say("非正常中断没有连续超过 3 个月，照常资本化。"),
    suspended: say("非正常中断连续超过 3 个月，中断各月暂停资本化。"),
  },
  period: {
    some: ({ capitalisedMonths: k }) => `本年资本化月份共 ${k} 个月。`,
    none: say("本年没有资本化月份。"),
  },
  specific: { present: null, absent: say("没有专门借款，专门借款各项不适用。") },
  idle: {
    notApplicable: null,
    noCapitalisedMonths: say("本年没有资本化月份，不计算闲置资金收益。"),
    noYield: say("闲置资金收益率为 0，不冲减。"),
    noIdleFunds: say("资本化月份内专门借款资金没有闲置。"),
    positive: ({ idleIncome }) =>
      `资本化期间有闲置专门借款资金，其收益 ${idleIncome} 元冲减资本化金额。`,
  },
  specificAllocation: {
    notApplicable: null,
    noInterest: say("专门借款利率为 0，没有利息可资本化或费用化。"),
    noCapitalisedMonths: say("本年没有资本化月份，专门借款利息全部费用化。"),
    all: say("全年都在资本化期间，专门借款利息没有费用化部分。"),
    partly: ({ capitalisedMonths: k }) => `资本化期间以外 ${12 - k} 个月的专门借款利息费用化。`,
  },
  general: {
    noCapitalisedMonths: say("本年没有资本化月份，一般借款利息全部费用化。"),
    noExcess: say("资本化月份内累计支出未超过专门借款，一般借款不资本化。"),
    noGeneralBorrowing: say("超过专门借款的支出没有一般借款占用，本页不资本化。"),
    noInterest: say("一般借款利率均为 0，没有利息可资本化。"),
    belowCap: say("按资本化率计算的金额未超过一般借款利息，按该金额资本化。"),
    atCap: say("按资本化率计算的金额恰好等于一般借款利息，利息全部资本化。"),
    capped: say("按资本化率计算的金额超过一般借款利息，以实际利息为限。"),
  },
} as const satisfies { [Key in keyof BorrowingCostsClaims]: Table<Key> };

const en = {
  suspension: {
    noneEntered: say(
      "No interruption is entered: every month from the start to the end is capitalised.",
    ),
    normal: say("The interruption is a normal one, so capitalisation continues."),
    notLongEnough: say(
      "The abnormal interruption is not more than three months in a row, so capitalisation continues.",
    ),
    suspended: say(
      "The abnormal interruption runs more than three months in a row, so capitalisation is suspended in its months.",
    ),
  },
  period: {
    some: ({ capitalisedMonths: k }) => `${k} months of the year are capitalised.`,
    none: say("No month of the year is capitalised."),
  },
  specific: {
    present: null,
    absent: say("There is no specific borrowing, so its figures do not apply."),
  },
  idle: {
    notApplicable: null,
    noCapitalisedMonths: say(
      "No month of the year is capitalised, so no income on idle funds is calculated.",
    ),
    noYield: say("The yield on idle funds is 0, so nothing is deducted."),
    noIdleFunds: say("In the capitalised months none of the specific borrowing's funds lay idle."),
    positive: ({ idleIncome }) =>
      `Idle specific funds in the capitalisation period earned ${idleIncome}, deducted from the amount capitalised.`,
  },
  specificAllocation: {
    notApplicable: null,
    noInterest: say(
      "The specific borrowing's rate is 0, so there is no interest to capitalise or expense.",
    ),
    noCapitalisedMonths: say(
      "No month of the year is capitalised, so the specific borrowing's interest is all expensed.",
    ),
    all: say(
      "The whole year is in the capitalisation period, so none of the specific borrowing's interest is expensed.",
    ),
    partly: ({ capitalisedMonths: k }) =>
      `The specific interest for the ${12 - k} months outside the capitalisation period is expensed.`,
  },
  general: {
    noCapitalisedMonths: say(
      "No month of the year is capitalised, so the general borrowings' interest is all expensed.",
    ),
    noExcess: say(
      "In the capitalised months cumulative expenditure did not go above the specific borrowing, so no general borrowing cost is capitalised.",
    ),
    noGeneralBorrowing: say(
      "No general borrowing funds the expenditure above the specific borrowing, so nothing more is capitalised here.",
    ),
    noInterest: say("Every general borrowing's rate is 0, so there is no interest to capitalise."),
    belowCap: say(
      "The amount at the capitalisation rate is below the general interest, so that amount is capitalised.",
    ),
    atCap: say(
      "The amount at the capitalisation rate exactly equals the general interest, so it is capitalised in full.",
    ),
    capped: say(
      "The amount at the capitalisation rate is above the general interest, so it is limited to the actual interest.",
    ),
  },
} as const satisfies { [Key in keyof BorrowingCostsClaims]: Table<Key> };

const words = { zh, en } as const;
const sentence = <Key extends keyof BorrowingCostsClaims>(
  language: ClaimLanguage,
  key: Key,
  claims: BorrowingCostsClaims,
  figures: ClaimFigures,
) => {
  // Each table satisfies Table<Key> above; the lookup is by the claim's own value.
  const table: Record<string, Words | null> = words[language][key];
  return table[claims[key]]?.(figures) ?? "";
};

/** Each part of the answer's claims in its order; an empty string where nothing is said. */
export function borrowingCostsClaimText(
  language: ClaimLanguage,
  claims: BorrowingCostsClaims,
  figures: ClaimFigures,
) {
  const of = (key: keyof BorrowingCostsClaims) => sentence(language, key, claims, figures);
  return {
    period: [of("suspension"), of("period")],
    specific: [of("specific"), of("idle"), of("specificAllocation")],
    general: [of("general")],
  };
}
