import type { LessorLeaseClaims } from "@erp/core/application";

// FAMA-75 (D1309, S63 rule 31): one pattern per claim sentence and per classification's detail
// sentence, matching its Chinese and English wording by a whole branch phrase (#947: never words
// the teaching paragraph also holds), written here rather than taken from
// lessor-lease-claim-text.ts so the tests check the words independently. The Copilot instruction
// quotes amounts unformatted, the demo answer and the page grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  term: {
    met: pattern(
      "租赁期 {n} 期达到使用寿命 {n} 期的 75%，满足租赁期标准|{n}-period term is at least 75% of the {n}-period useful life, so the term test is met",
    ),
    notMet: pattern(
      "租赁期 {n} 期不到使用寿命 {n} 期的 75%，不满足租赁期标准|{n}-period term is under 75% of the {n}-period useful life, so the term test is not met",
    ),
  },
  presentValue: {
    met: pattern(
      "租赁收款额现值 {n} 达到公允价值 {n} 的 90%，满足现值标准|present value of {n} is at least 90% of the {n} fair value, so the present-value test is met",
    ),
    notMet: pattern(
      "租赁收款额现值 {n} 不到公允价值 {n} 的 90%，不满足现值标准|present value of {n} is under 90% of the {n} fair value, so the present-value test is not met",
    ),
  },
  classification: {
    finance: pattern(
      "据此分类为融资租赁：租赁投资总额 {n}，租赁投资净额 {n}，未实现融资收益 {n}。|So it is a finance lease: gross investment {n}, net investment {n}, unearned finance income {n}",
    ),
    operating: pattern(
      "据此分类为经营租赁：每期确认租金收入 {n}，租赁期合计 {n}。|So it is an operating lease: rental income of {n} each period, {n} over the term",
    ),
  },
} as const;

/** Either test met makes a finance lease (D1309 ④). */
export const classificationOf = ({ term, presentValue }: LessorLeaseClaims) =>
  term === "met" || presentValue === "met" ? "finance" : "operating";

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations(claims: LessorLeaseClaims) {
  const said: RegExp[] = [
    claimPatterns.term[claims.term],
    claimPatterns.presentValue[claims.presentValue],
    claimPatterns.classification[classificationOf(claims)],
  ];
  const every = Object.values(claimPatterns).flatMap((sentences) => Object.values(sentences));
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
