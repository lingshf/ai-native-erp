import {
  type ProvisionClaims,
  type ProvisionsContext,
  provisionsClaimSentences,
  provisionsClaims,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;

const zhTier = {
  recognise: (p: string) => `流出可能性 ${p}% 高于 50%，属于很可能，确认预计负债。`,
  disclose: (p: string) =>
    `流出可能性 ${p}% 高于 5% 且不超过 50%，不确认预计负债，作为或有负债披露。`,
  none: (p: string) => `流出可能性 ${p}% 不超过 5%，属于极小可能，既不确认也不披露。`,
} as const satisfies Record<ProvisionClaims["classification"], (p: string) => string>;

const zhBasis = {
  mostLikely: (e: string) =>
    `最佳估计数 ${e} 元取最可能结果（简化处理：未按 IAS 37 第 40 段调整）。`,
  expectedValue: (e: string) => `最佳估计数 ${e} 元是各结果的期望值。`,
  midpoint: (e: string) => `最佳估计数 ${e} 元是区间中点，区间内各点可能性相同。`,
} as const satisfies Record<ProvisionClaims["basis"], (e: string) => string>;

/** The Chinese counterpart of the English basis sentence, remote outflows included (FA24-3). */
const zhBasisSentence = (claims: ProvisionClaims) => {
  if (claims.classification === "none")
    return `流出属于极小可能，无需计量最佳估计数；按页面口径算出的 ${claims.bestEstimate} 元仅供参考。`;
  return claims.degenerateRange
    ? `区间上下限相等，金额确定为 ${claims.bestEstimate} 元，即最佳估计数。`
    : zhBasis[claims.basis](claims.bestEstimate);
};

/** The Chinese counterpart of `provisionsClaimSentences`, one sentence per claim field. */
function zhClaimSentences(claims: ProvisionClaims): string {
  return [
    zhTier[claims.classification](claims.likelihood),
    zhBasisSentence(claims),
    claims.discounted &&
      `按现值计量，账面金额 ${claims.discounted.carrying} 元低于最佳估计数，第一年利息 ${claims.discounted.firstYearInterest} 元。`,
    claims.discountNoEffect &&
      `按现值计量，但折现后金额按分舍入仍等于最佳估计数：账面金额 ${claims.discountNoEffect.carrying} 元，第一年利息 ${claims.discountNoEffect.firstYearInterest} 元。`,
    claims.undiscounted && "不折现，没有利息需要确认。",
    claims.reimbursementAsset &&
      `补偿基本确定能收到，单独确认资产 ${claims.reimbursementAsset} 元，不从预计负债中扣减。`,
    claims.reimbursementCapped && "补偿资产以预计负债的账面金额为上限。",
  ]
    .filter((claim): claim is string => typeof claim === "string")
    .join("");
}

const principles = {
  zh: "会计原理：现时义务很可能导致经济利益流出且金额能可靠计量时确认预计负债；可能但非很可能时只披露或有负债，极小可能时不披露。最佳估计数按单项最可能结果、大量项目期望值或区间中点确定，货币时间价值重大时折现。补偿基本确定时单独确认资产，不超过负债账面金额。本页只计算，不记账。",
  en: "Accounting principles: a provision is recognised when a present obligation probably leads to an outflow that can be estimated reliably; a possible one is disclosed as a contingent liability and a remote one is not. The best estimate is the most likely outcome, the expected value or the range midpoint, discounted when the time value is material. A virtually certain reimbursement is a separate asset, capped at the provision. Nothing is posted.",
};

/**
 * FAMA-48 (D1141): the demo interpretation of FA-24. Every sentence comes from
 * `provisionsClaims` (S60 rule 23); nothing is decided from the figures here.
 */
export function demoProvisions({
  input,
  result,
}: Pick<ProvisionsContext, "input" | "result">): Script {
  const claims = provisionsClaims(input, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${zhClaimSentences(claims)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${provisionsClaimSentences(claims).join(" ")}`,
      principles: principles.en,
    },
  };
}
