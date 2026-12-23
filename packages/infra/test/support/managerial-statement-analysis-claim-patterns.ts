import type { ManagerialStatementAnalysisClaims } from "@erp/core/application";

// FAMA-89 (D1337, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole sentence (#947: never words the teaching paragraph also holds), written here
// rather than taken from managerial-statement-analysis-claim-text.ts so the tests check the words
// independently. Figures may be grouped and negative.
const figure = String.raw`-?[\d,]+\.\d\d`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const spreadPatterns = {
  positive: pattern(
    "本年经营差异率 {n}% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。|This year's operating spread \\({n}%\\) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE\\.",
  ),
  negative: pattern(
    "本年经营差异率 {n}% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。|This year's operating spread \\({n}%\\) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE\\.",
  ),
  zero: pattern(
    "本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。|This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged\\.",
  ),
} as const;

export const mainDriverPatterns = {
  operating: pattern(
    "三项影响中净经营资产净利率变动的影响（{n} 个百分点）绝对值最大，权益净利率的变动主要来自经营。|The RNOA change has the largest effect \\({n} points\\): ROE moved mainly with operations\\.",
  ),
  interestRate: pattern(
    "三项影响中税后利息率变动的影响（{n} 个百分点）绝对值最大，权益净利率的变动主要来自借款成本。|The interest-rate change has the largest effect \\({n} points\\): ROE moved mainly with the cost of debt\\.",
  ),
  leverage: pattern(
    "三项影响中净财务杠杆变动的影响（{n} 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。|The leverage change has the largest effect \\({n} points\\): ROE moved mainly with the share of debt\\.",
  ),
  tie: pattern(
    "三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。|Two or three effects share the largest size, so no single factor leads\\.",
  ),
} as const;

/** The facts sentence: the ten inputs, prior / this year. */
export const factsPattern = pattern(
  "上年 / 本年：营业收入 {n} / {n}，税后经营净利润 {n} / {n}，税后利息费用 {n} / {n}，净经营资产 {n} / {n}，净负债 {n} / {n}。|Prior / this year: revenue {n} / {n}, NOPAT {n} / {n}, after-tax interest {n} / {n}, NOA {n} / {n}, net debt {n} / {n}\\.",
);

/** The method sentence every answer states before the claims, in either language. */
export const methodPattern = pattern(
  "上年净经营资产净利率 {n}%、税后利息率 {n}%、净财务杠杆 {n}，权益净利率 {n}%；本年依次为 {n}%、{n}%、{n}、{n}%；权益净利率变动 {n} 个百分点。|Prior year: RNOA {n}%, after-tax interest rate {n}%, leverage {n}, ROE {n}%; this year: {n}%, {n}%, {n}, {n}%; change {n} points\\.",
);

/** The substitution sentence, the same for every result. */
export const factorPattern = pattern(
  "连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 {n}、{n}、{n} 个百分点。|Chain substitution \\(RNOA, then the interest rate, then leverage\\) gives effects of {n}, {n} and {n} points\\.",
);

/** The two claim sentences to say for `claims`, and every other one not to. */
export function claimExpectations({ spread, mainDriver }: ManagerialStatementAnalysisClaims) {
  const said = [spreadPatterns[spread], mainDriverPatterns[mainDriver]];
  const unsaid = [...Object.values(spreadPatterns), ...Object.values(mainDriverPatterns)].filter(
    (other) => !said.includes(other),
  );
  return { said, unsaid };
}
