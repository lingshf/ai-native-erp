import type { BusinessCombinationClaims } from "@erp/core/application";

// FAMA-79 (D1315, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from business-combination-claim-text.ts so the tests check the words
// independently. The Copilot instruction quotes amounts unformatted, the demo answer and the page
// grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  controlType: {
    nonCommon: pattern(
      "非同一控制：长期股权投资按合并成本 {n} 入账，可辨认净资产公允价值份额 {n}，少数股东权益 {n}。|Not under common control: the investment is carried at the {n} cost; the share of net assets at fair value is {n} and the non-controlling interest {n}\\.",
    ),
    common: pattern(
      "同一控制：长期股权投资按被合并方账面净资产的 {n}% 入账，初始投资成本 {n}，不确认商誉。|Under common control: the investment is carried at {n}% of book net assets, {n}, with no goodwill\\.",
    ),
  },
  consideration: {
    nonCommon: {
      exceeds: pattern(
        "合并成本 {n} 超过所取得份额 {n}，差额 {n} 在合并财务报表中确认为商誉。|The {n} cost exceeds the {n} share, so the {n} difference is goodwill in the consolidated statements\\.",
      ),
      notExceeds: pattern(
        "合并成本 {n} 不超过所取得份额 {n}，差额 {n} 计入当期营业外收入。|The {n} cost does not exceed the {n} share, so the {n} difference is non-operating income of the period\\.",
      ),
    },
    common: {
      exceeds: pattern(
        "支付的对价 {n} 超过初始投资成本 {n}，差额 {n} 先冲减资本公积（股本溢价）{n}，不足部分冲减留存收益 {n}。|The {n} paid exceeds the {n} initial cost, so the {n} difference reduces share premium by {n}, then retained earnings by {n}\\.",
      ),
      notExceeds: pattern(
        "支付的对价 {n} 不超过初始投资成本 {n}，差额 {n} 计入资本公积（股本溢价）。|The {n} paid does not exceed the {n} initial cost, so the {n} difference is added to share premium\\.",
      ),
    },
  },
} as const;

/** The sentences to say for `claims`, and every other claim sentence not to. */
export function claimExpectations({ controlType, consideration }: BusinessCombinationClaims) {
  const said: RegExp[] = [
    claimPatterns.controlType[controlType],
    claimPatterns.consideration[controlType][consideration],
  ];
  const every = [
    ...Object.values(claimPatterns.controlType),
    ...Object.values(claimPatterns.consideration).flatMap((cells) => Object.values(cells)),
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
