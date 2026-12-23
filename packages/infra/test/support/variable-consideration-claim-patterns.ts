import type { VariableConsiderationContextResult } from "@erp/core/application";

// FAMA-90 (D1340, S63 rule 31): one pattern per value of each of FA-44's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here from the task book's 渲染清单 rather than taken from
// variable-consideration-claim-text.ts so the tests check the words independently. {n} is an
// amount, never signed; the instruction quotes figures unformatted, the demo answer grouped.
const amount = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", amount), "u");

export const constraintPatterns = {
  binding: pattern(
    "估计额 {n} 高于限制上限 {n}：只把 {n} 计入交易价格，{n} 暂不计入，交易价格为 {n}。|The estimate {n} exceeds the constraint limit {n}: only {n} enters the transaction price, {n} stays out, and the price is {n}\\.",
  ),
  notBinding: pattern(
    "估计额 {n} 不高于限制上限 {n}：全部计入交易价格，交易价格为 {n}。|The estimate {n} is within the constraint limit {n}: all of it enters the transaction price, which is {n}\\.",
  ),
} as const;

export const methodGapPatterns = {
  expectedHigher: pattern(
    "期望值高于最可能发生金额，两种方法的估计相差 {n}。|The expected value exceeds the most likely amount by {n}\\.",
  ),
  mostLikelyHigher: pattern(
    "最可能发生金额高于期望值，两种方法的估计相差 {n}。|The most likely amount exceeds the expected value by {n}\\.",
  ),
  equal: pattern(
    "期望值与最可能发生金额相等，两种方法的估计相同。|The expected value equals the most likely amount, so both methods give the same estimate\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: VariableConsiderationContextResult) {
  const constraint = constraintPatterns[claims.constraint];
  const methodGap = methodGapPatterns[claims.methodGap];
  return {
    said: [constraint, methodGap],
    unsaid: [...others(constraintPatterns, constraint), ...others(methodGapPatterns, methodGap)],
  };
}
