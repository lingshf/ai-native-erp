import type {
  BusinessCombinationClaims,
  BusinessCombinationConsideration,
} from "./business-combination-claims.ts";
import {
  type BusinessCombinationControlType,
  type BusinessCombinationInput,
  businessCombinationFieldText,
} from "./business-combination-fields.ts";

// FAMA-79 (D1315 ⑤, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama79.py) counts them. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces agree. The
// consideration's sentence is chosen by both claims; there is no separate detail sentence.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface BusinessCombinationClaimFigures {
  /** C and p, the inputs; p to two places without its percent sign. */
  readonly consideration: string;
  readonly sharePercent: string;
  /** SF, NCI, GW and BG; empty under common control. */
  readonly fairShare: string;
  readonly nonControllingInterest: string;
  readonly goodwill: string;
  readonly bargainGain: string;
  /** SB, D, KR, RE and KA; empty when not under common control. */
  readonly bookShare: string;
  readonly difference: string;
  readonly premiumReduced: string;
  readonly retainedReduced: string;
  readonly premiumAdded: string;
}
type Say = (figures: BusinessCombinationClaimFigures) => string;
interface Language {
  readonly controlType: Record<BusinessCombinationControlType, Say>;
  readonly consideration: Record<
    BusinessCombinationControlType,
    Record<BusinessCombinationConsideration, Say>
  >;
  readonly teaching: readonly string[];
}

const zh: Language = {
  controlType: {
    nonCommon: (f) =>
      `非同一控制：长期股权投资按合并成本 ${f.consideration} 入账，可辨认净资产公允价值份额 ${f.fairShare}，少数股东权益 ${f.nonControllingInterest}。`,
    common: (f) =>
      `同一控制：长期股权投资按被合并方账面净资产的 ${f.sharePercent}% 入账，初始投资成本 ${f.bookShare}，不确认商誉。`,
  },
  consideration: {
    nonCommon: {
      exceeds: (f) =>
        `合并成本 ${f.consideration} 超过所取得份额 ${f.fairShare}，差额 ${f.goodwill} 在合并财务报表中确认为商誉。`,
      notExceeds: (f) =>
        `合并成本 ${f.consideration} 不超过所取得份额 ${f.fairShare}，差额 ${f.bargainGain} 计入当期营业外收入。`,
    },
    common: {
      exceeds: (f) =>
        `支付的对价 ${f.consideration} 超过初始投资成本 ${f.bookShare}，差额 ${f.difference} 先冲减资本公积（股本溢价）${f.premiumReduced}，不足部分冲减留存收益 ${f.retainedReduced}。`,
      notExceeds: (f) =>
        `支付的对价 ${f.consideration} 不超过初始投资成本 ${f.bookShare}，差额 ${f.premiumAdded} 计入资本公积（股本溢价）。`,
    },
  },
  teaching: [
    "参与合并的企业在合并前后均受同一方最终控制且非暂时性的，为同一控制下的企业合并：合并方按被合并方账面净资产的份额确认长期股权投资，与支付对价的差额调整资本公积（股本溢价），不足冲减的调整留存收益。",
    "其余为非同一控制下的企业合并：购买方按合并成本确认长期股权投资，合并成本超过所取得可辨认净资产公允价值份额的差额，在合并财务报表中确认为商誉。",
    "合并成本小于该份额的差额，经复核后计入当期损益。",
  ],
};

const en: Language = {
  controlType: {
    nonCommon: (f) =>
      `Not under common control: the investment is carried at the ${f.consideration} cost; the share of net assets at fair value is ${f.fairShare} and the non-controlling interest ${f.nonControllingInterest}.`,
    common: (f) =>
      `Under common control: the investment is carried at ${f.sharePercent}% of book net assets, ${f.bookShare}, with no goodwill.`,
  },
  consideration: {
    nonCommon: {
      exceeds: (f) =>
        `The ${f.consideration} cost exceeds the ${f.fairShare} share, so the ${f.goodwill} difference is goodwill in the consolidated statements.`,
      notExceeds: (f) =>
        `The ${f.consideration} cost does not exceed the ${f.fairShare} share, so the ${f.bargainGain} difference is non-operating income of the period.`,
    },
    common: {
      exceeds: (f) =>
        `The ${f.consideration} paid exceeds the ${f.bookShare} initial cost, so the ${f.difference} difference reduces share premium by ${f.premiumReduced}, then retained earnings by ${f.retainedReduced}.`,
      notExceeds: (f) =>
        `The ${f.consideration} paid does not exceed the ${f.bookShare} initial cost, so the ${f.premiumAdded} difference is added to share premium.`,
    },
  },
  teaching: [
    "Under common control (the same party ultimately controls both entities before and after, not transitorily) the acquirer carries the investment at its share of book net assets, and the difference from the price goes to share premium, then retained earnings.",
    "Otherwise it is carried at cost, and any excess over the share of identifiable net assets at fair value is consolidated goodwill.",
    "A shortfall below that share is, after reassessment, recognised in profit or loss.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const businessCombinationTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings, null for the other type. */
export type BusinessCombinationClaimSource = Readonly<
  Record<
    Exclude<keyof BusinessCombinationClaimFigures, "consideration" | "sharePercent">,
    string | null
  >
>;
/** The two inputs the sentences quote, as normalised two-place texts. */
export interface BusinessCombinationClaimInputs {
  readonly consideration: string;
  readonly sharePercent: string;
}

/** C and p as the sentences quote them, normalised to two places. */
export const businessCombinationClaimInputs = (
  input: BusinessCombinationInput,
): BusinessCombinationClaimInputs => ({
  consideration: businessCombinationFieldText("consideration", input.consideration),
  sharePercent: businessCombinationFieldText("sharePercent", input.sharePercent),
});

/**
 * The figures the sentences quote, the amounts passed through `format` (the page groups digits);
 * the share is quoted as it is, and a figure of the other type is empty.
 */
export function businessCombinationClaimFigures(
  result: BusinessCombinationClaimSource,
  inputs: BusinessCombinationClaimInputs,
  format: (value: string) => string = (value) => value,
): BusinessCombinationClaimFigures {
  const amount = (value: string | null) => (value === null ? "" : format(value));
  return {
    consideration: format(inputs.consideration),
    sharePercent: inputs.sharePercent,
    fairShare: amount(result.fairShare),
    nonControllingInterest: amount(result.nonControllingInterest),
    goodwill: amount(result.goodwill),
    bargainGain: amount(result.bargainGain),
    bookShare: amount(result.bookShare),
    difference: amount(result.difference),
    premiumReduced: amount(result.premiumReduced),
    retainedReduced: amount(result.retainedReduced),
    premiumAdded: amount(result.premiumAdded),
  };
}

/** The claim sentences: the combination type, then where the difference goes. */
export function businessCombinationClaimText(
  language: ClaimLanguage,
  claims: BusinessCombinationClaims,
  figures: BusinessCombinationClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.controlType[claims.controlType](figures),
    table.consideration[claims.controlType][claims.consideration](figures),
  ];
}
