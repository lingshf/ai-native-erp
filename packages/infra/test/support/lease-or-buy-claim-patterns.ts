import type { LeaseOrBuyClaims } from "@erp/core/application";

// FAMA-77 (D1311, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from lease-or-buy-claim-text.ts so the tests check the words
// independently. Amounts are signed: the Copilot instruction quotes them unformatted with "-",
// the demo answer grouped with "−" (U+2212).
const figure = String.raw`[-\u2212]?[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  decision: {
    leaseBetter: pattern(
      "净租赁优势 {n} 为正：税后租金现值 {n} 低于购买的净成本现值 {n}，租赁更划算。|Net advantage of leasing {n} is positive: after-tax rent costs {n} in present value, less than the {n} net cost of buying\\.",
    ),
    leaseNotBetter: pattern(
      "净租赁优势 {n} 不为正：税后租金现值 {n} 不低于购买的净成本现值 {n}，租赁不比购买划算。|Net advantage of leasing {n} is not positive: after-tax rent costs {n} in present value, not less than the {n} net cost of buying\\.",
    ),
  },
  residualTax: {
    gainTaxed: pattern(
      "期末残值变现 {n} 高于账面价值 {n}，利得 {n} 要交所得税 {n}，税后残值现金流 {n}。|Residual proceeds {n} exceed book value {n}; the {n} gain is taxed {n}, leaving {n} after tax\\.",
    ),
    noGainTax: pattern(
      "期末残值变现 {n} 不高于账面价值 {n}，没有利得要交税（损失可抵税），税后残值现金流 {n}。|Residual proceeds {n} do not exceed book value {n}, so no gain is taxed \\(a loss saves tax\\); after tax the residual brings {n}\\.",
    ),
  },
} as const;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ decision, residualTax }: LeaseOrBuyClaims) {
  const said: RegExp[] = [claimPatterns.decision[decision], claimPatterns.residualTax[residualTax]];
  const every = [
    ...Object.values(claimPatterns.decision),
    ...Object.values(claimPatterns.residualTax),
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
