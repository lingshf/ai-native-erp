import type {
  LeaseOrBuyClaims,
  LeaseOrBuyDecision,
  LeaseOrBuyResidualTax,
} from "./lease-or-buy-claims.ts";

// FAMA-77 (D1311 ⑤, S63 rule 31, D1253 ②): the words for each claim value, the detail sentence
// and the teaching paragraph, in Chinese and English. The page, the demo answer and the Copilot
// instruction take their sentences from here, chosen only by `result.claims`, so the three
// surfaces cannot say different things. The wording matches recompute-fama77.py word for word.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface LeaseOrBuyClaimFigures {
  /** NAL, signed. */
  readonly netAdvantageOfLeasing: string;
  /** PVL. */
  readonly pvAfterTaxRent: string;
  /** PC. */
  readonly netCostOfBuying: string;
  /** R, the input. */
  readonly residualProceeds: string;
  /** BV. */
  readonly bookValueAtEnd: string;
  /** G, signed. */
  readonly disposalGain: string;
  /** TG, signed. */
  readonly gainTax: string;
  /** RC. */
  readonly afterTaxResidual: string;
  /** PVS. */
  readonly pvTaxShields: string;
  /** PVR. */
  readonly pvResidual: string;
  /** r in percent, two places. */
  readonly afterTaxBorrowingRate: string;
  /** AF and DF, four places. */
  readonly annuityFactor: string;
  readonly discountFactor: string;
}
type Say = (figures: LeaseOrBuyClaimFigures) => string;
interface Language {
  readonly decision: Record<LeaseOrBuyDecision, Say>;
  readonly residualTax: Record<LeaseOrBuyResidualTax, Say>;
  readonly detail: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  decision: {
    leaseBetter: (f) =>
      `净租赁优势 ${f.netAdvantageOfLeasing} 为正：税后租金现值 ${f.pvAfterTaxRent} 低于购买的净成本现值 ${f.netCostOfBuying}，租赁更划算。`,
    leaseNotBetter: (f) =>
      `净租赁优势 ${f.netAdvantageOfLeasing} 不为正：税后租金现值 ${f.pvAfterTaxRent} 不低于购买的净成本现值 ${f.netCostOfBuying}，租赁不比购买划算。`,
  },
  residualTax: {
    gainTaxed: (f) =>
      `期末残值变现 ${f.residualProceeds} 高于账面价值 ${f.bookValueAtEnd}，利得 ${f.disposalGain} 要交所得税 ${f.gainTax}，税后残值现金流 ${f.afterTaxResidual}。`,
    noGainTax: (f) =>
      `期末残值变现 ${f.residualProceeds} 不高于账面价值 ${f.bookValueAtEnd}，没有利得要交税（损失可抵税），税后残值现金流 ${f.afterTaxResidual}。`,
  },
  detail: (f) =>
    `折旧抵税现值 ${f.pvTaxShields}，残值现值 ${f.pvResidual}；税后借款利率 ${f.afterTaxBorrowingRate}%，年金现值系数 ${f.annuityFactor}，复利现值系数 ${f.discountFactor}。`,
  teaching: [
    "租赁或购买决策比较两种方式税后现金流出的现值：净租赁优势 = 购买的净成本现值 − 税后租金现值，为正时租赁更划算。",
    "租金和折旧抵税的风险与借款相当，用税后借款利率折现；期末残值风险较大，用项目要求的报酬率折现。",
    "残值变现高于账面价值的利得要交所得税，低于账面价值的损失可以抵税。",
  ],
};

const en: Language = {
  decision: {
    leaseBetter: (f) =>
      `Net advantage of leasing ${f.netAdvantageOfLeasing} is positive: after-tax rent costs ${f.pvAfterTaxRent} in present value, less than the ${f.netCostOfBuying} net cost of buying.`,
    leaseNotBetter: (f) =>
      `Net advantage of leasing ${f.netAdvantageOfLeasing} is not positive: after-tax rent costs ${f.pvAfterTaxRent} in present value, not less than the ${f.netCostOfBuying} net cost of buying.`,
  },
  residualTax: {
    gainTaxed: (f) =>
      `Residual proceeds ${f.residualProceeds} exceed book value ${f.bookValueAtEnd}; the ${f.disposalGain} gain is taxed ${f.gainTax}, leaving ${f.afterTaxResidual} after tax.`,
    noGainTax: (f) =>
      `Residual proceeds ${f.residualProceeds} do not exceed book value ${f.bookValueAtEnd}, so no gain is taxed (a loss saves tax); after tax the residual brings ${f.afterTaxResidual}.`,
  },
  detail: (f) =>
    `PV of tax shields ${f.pvTaxShields}; PV of residual ${f.pvResidual}; after-tax borrowing rate ${f.afterTaxBorrowingRate}%, annuity factor ${f.annuityFactor}, discount factor ${f.discountFactor}.`,
  teaching: [
    "Lease or buy compares the present value of after-tax outflows: net advantage of leasing = net cost of buying − PV of after-tax rent; lease if it is positive.",
    "Rent and tax shields are as risky as debt and use the after-tax borrowing rate; the residual is riskier and uses the project's required return.",
    "A gain over book value on disposal is taxed; a loss saves tax.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const leaseOrBuyTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read: amounts as two-place strings, factors as four-place. */
export type LeaseOrBuyClaimSource = Omit<LeaseOrBuyClaimFigures, "residualProceeds">;

/** The quoted rate and factors, which keep their own places and take no digit grouping. */
const UNFORMATTED = ["afterTaxBorrowingRate", "annuityFactor", "discountFactor"] as const;
/** The quoted amounts. */
const AMOUNTS = [
  "netAdvantageOfLeasing",
  "pvAfterTaxRent",
  "netCostOfBuying",
  "bookValueAtEnd",
  "disposalGain",
  "gainTax",
  "afterTaxResidual",
  "pvTaxShields",
  "pvResidual",
] as const;

/**
 * The figures the sentences quote: the result and the residual proceeds (a normalised two-place
 * text). Amounts pass through `format` (the page groups digits); the rate and factors do not.
 */
export function leaseOrBuyClaimFigures(
  result: LeaseOrBuyClaimSource,
  residualProceeds: string,
  format: (value: string) => string = (value) => value,
): LeaseOrBuyClaimFigures {
  const amounts = AMOUNTS.map((key) => [key, format(result[key])]);
  const rates = UNFORMATTED.map((key) => [key, result[key]]);
  return {
    ...(Object.fromEntries([...amounts, ...rates]) as LeaseOrBuyClaimSource),
    residualProceeds: format(residualProceeds),
  };
}
/** The claim sentences — the decision, then the residual tax — and the detail sentence. */
export function leaseOrBuyClaimText(
  language: ClaimLanguage,
  claims: LeaseOrBuyClaims,
  figures: LeaseOrBuyClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.decision[claims.decision](figures),
    table.residualTax[claims.residualTax](figures),
    table.detail(figures),
  ];
}
