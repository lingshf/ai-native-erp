import type { FinancialLeverageClaims } from "@erp/core/application";

// FAMA-65 (D1258, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from financial-leverage-claim-text.ts so the tests check the words
// independently. The principle says “债务筹资的每股收益更高” and "debt financing gives the higher
// EPS", so the choice is matched by its plan name in brackets, which the principle never has.
const figure = String.raw`[\d,.\u2212]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  choice: {
    debt: pattern(
      "高于每股收益无差别点 {n}，增加债务（方案乙）的每股收益更高|is above the EPS indifference point {n}, so additional debt \\(plan B\\) gives the higher EPS",
    ),
    equity: pattern(
      "低于每股收益无差别点 {n}，增发股票（方案甲）的每股收益更高|is below the EPS indifference point {n}, so new shares \\(plan A\\) give the higher EPS",
    ),
    indifferent: pattern(
      "预计息税前利润等于每股收益无差别点 {n}，两方案的每股收益相等|Expected EBIT equals the EPS indifference point {n}; both plans give the same EPS",
    ),
  },
  shownTie: {
    eps: pattern(
      "；两方案每股收益按四位小数显示都是 {n}，差异来自未舍入的值|; both plans' EPS shows as {n} to four places",
    ),
    ebit: pattern(
      "预计息税前利润与每股收益无差别点按分显示都是 {n}；按未舍入的值，息税前利润略[高低]于无差别点|Expected EBIT and the EPS indifference point both show as {n} to the cent; unrounded, EBIT is slightly (?:above|below) the point",
    ),
  },
  /** The EBIT-tie sentence's better plan, said after “略高于” / “略低于”. */
  ebitTieChoice: {
    debt: pattern(
      "略高于无差别点，增加债务（方案乙）|slightly above the point, so additional debt",
    ),
    equity: pattern("略低于无差别点，增发股票（方案甲）|slightly below the point, so new shares"),
  },
  leverageDefined: {
    both: pattern(
      "财务杠杆系数：方案甲 {n}，方案乙 {n}；总杠杆系数：方案甲 {n}，方案乙 {n}|Financial leverage: plan A {n}, plan B {n}; total leverage: plan A {n}, plan B {n}",
    ),
    equityOnly: pattern(
      "方案乙的息税前利润不高于利息与税前优先股股利之和，财务杠杆系数不适用；方案甲为 {n}|Under plan B, EBIT does not exceed interest plus pre-tax preferred dividends, so its financial leverage is not applicable; plan A's is {n}",
    ),
    neither: pattern(
      "两方案的息税前利润都不高于利息与税前优先股股利之和，财务杠杆系数都不适用|Under both plans, EBIT does not exceed interest plus pre-tax preferred dividends",
    ),
  },
} as const;

/** Said only when a shown tie is explained. */
export const unrounded = /未舍入|unrounded/u;

/** The sentences to say for `claims`, and every other value's sentence not to. */
export function claimExpectations({ choice, leverageDefined, shownTie }: FinancialLeverageClaims) {
  const ebitTie = shownTie === "ebit" && choice !== "indifferent";
  const said: RegExp[] = [claimPatterns.leverageDefined[leverageDefined]];
  if (ebitTie) said.push(claimPatterns.shownTie.ebit, claimPatterns.ebitTieChoice[choice]);
  else said.push(claimPatterns.choice[choice]);
  if (shownTie === "eps") said.push(claimPatterns.shownTie.eps);
  const every = [
    ...Object.values(claimPatterns.choice),
    ...Object.values(claimPatterns.shownTie),
    ...Object.values(claimPatterns.ebitTieChoice),
    ...Object.values(claimPatterns.leverageDefined),
  ];
  const unsaid = every.filter((candidate) => !said.includes(candidate));
  if (shownTie === "none") unsaid.push(unrounded);
  return { said, unsaid };
}
