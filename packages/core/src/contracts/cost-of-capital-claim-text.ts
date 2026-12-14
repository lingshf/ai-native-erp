import type { CostOfCapitalInput } from "./cost-of-capital.ts";
import type { CostOfCapitalFigures } from "./cost-of-capital-calc.ts";
import type { CostOfCapitalClaims } from "./cost-of-capital-claims.ts";
import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-56 (D1195 ③, S63 rule 31): the words for each claim value and the fixed note, in Chinese
// and English. The page, the demo answer and the Copilot instruction all take their sentences from
// here, chosen only by `result.claims`, so the three surfaces cannot say different things. The tax
// shield is quoted as its own figure: never as the difference of two shown WACCs, and never as a
// product with the shown debt weight.

export type ClaimLanguage = "zh" | "en";
/** The shown percentages a claim may quote, already formatted for the language. */
export interface CostOfCapitalClaimFigures {
  readonly equityCapm: string;
  readonly equityDdm: string;
  readonly afterTaxDebt: string;
  readonly debtRate: string;
  readonly taxRate: string;
  readonly taxShield: string;
  readonly waccCapm: string;
  readonly waccDdm: string;
  /** |Rs_CAPM − Rs_DDM| of the two shown estimates. */
  readonly equityGap: string;
}
type Claims = CostOfCapitalClaims;
type Say = (figures: CostOfCapitalClaimFigures) => string;
interface Language {
  readonly debt: Record<Claims["debt"], Say>;
  readonly equityGap: Record<Claims["equityGap"], Say>;
  readonly principle: string;
}

const zhShield = (f: CostOfCapitalClaimFigures) =>
  `利息可在税前扣除，按未舍入的债务权重计算，税盾效应为 ${f.taxShield} 个百分点。`;
const enShield = (f: CostOfCapitalClaimFigures) =>
  `Interest is deductible before tax; on the unrounded debt weight the tax shield is ${f.taxShield} percentage points.`;

const zh: Language = {
  debt: {
    absent: (f) =>
      `没有债务，WACC 等于股权资本成本（CAPM ${f.equityCapm}%，股利增长模型 ${f.equityDdm}%），没有利息抵税效应。`,
    cheaper: (f) =>
      `税后债务成本 ${f.afterTaxDebt}%（税前 ${f.debtRate}% × (1 − ${f.taxRate}%)）低于两种方法估计的股权资本成本；${zhShield(f)}`,
    notCheaper: (f) =>
      `税后债务成本 ${f.afterTaxDebt}% 不低于至少一种方法估计的股权资本成本，与通常情形（债务成本低于股权成本）不同，宜复核输入；${zhShield(f)}`,
  },
  equityGap: {
    capmHigher: (f) =>
      `CAPM 估计 ${f.equityCapm}% 高于股利增长模型估计 ${f.equityDdm}%，相差 ${f.equityGap} 个百分点，对应 WACC 分别为 ${f.waccCapm}% 与 ${f.waccDdm}%。`,
    ddmHigher: (f) =>
      `股利增长模型估计 ${f.equityDdm}% 高于 CAPM 估计 ${f.equityCapm}%，相差 ${f.equityGap} 个百分点，对应 WACC 分别为 ${f.waccDdm}% 与 ${f.waccCapm}%。`,
    equal: (f) =>
      `两种方法估计的股权资本成本相同，均为 ${f.equityCapm}%，WACC 都是 ${f.waccCapm}%。`,
  },
  principle:
    "WACC 按市场价值确定权重；利息可在税前扣除，债务按税后成本 rd × (1 − T) 计入。股利增长模型的 D1 是下一期预计每股股利，只知道本期已付的 D0 时先按 D1 = D0 × (1 + g) 换算；该模型只适用于发放股利且股利按固定比率增长的公司。两种方法的估计通常不同，选用哪一种是判断，不是计算，本页不判断哪一种更合适。WACC 是公司整体的平均资本成本，项目风险与公司整体不同时，不能直接用作该项目的折现率。",
};

const en: Language = {
  debt: {
    absent: (f) =>
      `There is no debt: WACC equals the cost of equity (CAPM ${f.equityCapm}%, dividend growth model ${f.equityDdm}%), with no interest tax shield.`,
    cheaper: (f) =>
      `The after-tax cost of debt ${f.afterTaxDebt}% (pre-tax ${f.debtRate}% × (1 − ${f.taxRate}%)) is below both estimates of the cost of equity. ${enShield(f)}`,
    notCheaper: (f) =>
      `The after-tax cost of debt ${f.afterTaxDebt}% is not below at least one estimate of the cost of equity, unlike the usual case (debt costs less than equity); review the inputs. ${enShield(f)}`,
  },
  equityGap: {
    capmHigher: (f) =>
      `The CAPM estimate ${f.equityCapm}% is above the dividend growth model's ${f.equityDdm}% by ${f.equityGap} percentage points; the WACCs are ${f.waccCapm}% and ${f.waccDdm}%.`,
    ddmHigher: (f) =>
      `The dividend growth model estimate ${f.equityDdm}% is above the CAPM's ${f.equityCapm}% by ${f.equityGap} percentage points; the WACCs are ${f.waccDdm}% and ${f.waccCapm}%.`,
    equal: (f) =>
      `Both methods estimate the cost of equity at ${f.equityCapm}%; both WACCs are ${f.waccCapm}%.`,
  },
  principle:
    "WACC uses market-value weights and the after-tax cost of debt rd × (1 − T), interest being tax-deductible. D1 is next period's expected dividend; from D0, the dividend just paid, D1 = D0 × (1 + g). The dividend growth model fits only a company paying dividends that grow at a constant rate. Which estimate suits better is a judgement the page does not make. WACC is the company-wide rate, not the discount rate of a project of different risk.",
};

const words = { zh, en } as const;

/** The fixed note, the same on every surface. */
export const costOfCapitalPrinciple = (language: ClaimLanguage) => words[language].principle;

/** The shown equity weight: 100.00 minus the shown debt weight, so the two always add up. */
export const costOfCapitalEquityWeight = (debtWeight: string) =>
  fixed(10_000n - hundredths(debtWeight), 2);

type Shown = Pick<
  CostOfCapitalFigures,
  "equityCapm" | "equityDdm" | "afterTaxDebt" | "taxShield" | "waccCapm" | "waccDdm"
>;
type Given = Pick<CostOfCapitalInput, "debtRate" | "taxRate">;

/** The percentages the claims quote, each passed through `format` (the page groups digits). */
export function costOfCapitalClaimFigures(
  result: Shown,
  input: Given,
  format: (value: string) => string = (value) => value,
): CostOfCapitalClaimFigures {
  const normalised = (value: string) => format(fixed(hundredths(value), 2));
  const gap = hundredths(result.equityCapm) - hundredths(result.equityDdm);
  return {
    equityCapm: format(result.equityCapm),
    equityDdm: format(result.equityDdm),
    afterTaxDebt: format(result.afterTaxDebt),
    debtRate: normalised(input.debtRate),
    taxRate: normalised(input.taxRate),
    taxShield: format(result.taxShield),
    waccCapm: format(result.waccCapm),
    waccDdm: format(result.waccDdm),
    equityGap: format(fixed(gap < 0n ? -gap : gap, 2)),
  };
}

/** Each claim's sentence in the answer's order: debt (with the tax shield), then the estimates. */
export function costOfCapitalClaimText(
  language: ClaimLanguage,
  claims: Claims,
  figures: CostOfCapitalClaimFigures,
) {
  const table = words[language];
  return {
    debt: table.debt[claims.debt](figures),
    equityGap: table.equityGap[claims.equityGap](figures),
  };
}
