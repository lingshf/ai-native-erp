import type { ContractCostsClaims } from "@erp/core/application";

// FAMA-96 (D1361, S63 rule 31): one pattern per value of each of FA-47's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here from the task book's 渲染清单 rather than taken from contract-costs-claim-text.ts
// so the tests check the words independently. {n} is an amount or a count of months, never
// signed (the difference is quoted only by `none` and `partial`, where it is positive); the
// instruction quotes figures unformatted, the demo answer grouped.
const amount = String.raw`[\d,.]+`;
const pattern = (zh: string, en: string) =>
  new RegExp(`${zh}|${en}`.replaceAll("{n}", amount), "u");

export const expedientPatterns = {
  applied: pattern(
    "摊销期 {n} 个月，不超过一年：增量取得成本 {n} 采用简化处理，" +
      "在发生时计入当期损益，不确认为资产。",
    "{n} months is a year or less: the incremental cost {n} is expensed as incurred\\.",
  ),
  capitalised: pattern(
    "摊销期 {n} 个月，超过一年：增量取得成本 {n} 确认为合同取得成本，每月摊销 {n}。",
    "{n} months is over a year: the incremental cost {n} is an asset, amortised {n} a month\\.",
  ),
} as const;

export const impairmentPatterns = {
  nothingToTest: pattern(
    "减值前账面价值为 {n}，不需要减值测试。",
    "The carrying amount is {n}; there is nothing to test for impairment\\.",
  ),
  none: pattern(
    "减值前账面价值 {n} 不高于剩余对价 {n} 减估计将要发生的成本 {n} 后的差额 {n}：不计提减值。",
    "The carrying amount {n} does not exceed {n} less {n}, which is {n}: no impairment\\.",
  ),
  partial: pattern(
    "减值前账面价值 {n} 高于剩余对价 {n} 减估计将要发生的成本 {n} 后的差额 {n}：" +
      "计提减值 {n}，减值后账面价值为 {n}。",
    "The carrying amount {n} exceeds {n} less {n}, which is {n}: " +
      "an impairment of {n} leaves {n}\\.",
  ),
  full: pattern(
    "剩余对价 {n} 不超过估计将要发生的成本 {n}：减值前账面价值 {n} 全部计提减值。",
    "Consideration left {n} does not exceed costs to come {n}: all of {n} is impaired\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: { readonly claims: ContractCostsClaims }) {
  const expedient = expedientPatterns[claims.expedient];
  const impairment = impairmentPatterns[claims.impairment];
  return {
    said: [expedient, impairment],
    unsaid: [...others(expedientPatterns, expedient), ...others(impairmentPatterns, impairment)],
  };
}
