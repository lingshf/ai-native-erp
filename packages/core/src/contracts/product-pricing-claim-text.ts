import type {
  ProductPricingClaims,
  ProductPricingFullPrice,
  ProductPricingGap,
} from "./product-pricing-claims.ts";

// FAMA-76 (D1310 ⑤, S63 rule 31, D1253 ②): the words for each claim value, the detail sentence
// and the teaching paragraph, in Chinese and English. The page, the demo answer and the Copilot
// instruction take their sentences from here, chosen only by `result.claims`, so the three
// surfaces cannot say different things.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface ProductPricingClaimFigures {
  /** UMC. */
  readonly unitManufacturingCost: string;
  /** TC. */
  readonly targetCost: string;
  /** gap, signed. */
  readonly costGap: string;
  /** P1. */
  readonly fullCostPlusPrice: string;
  /** TP, the input. */
  readonly targetPrice: string;
  /** VMC. */
  readonly unitVariableCost: string;
  /** P2. */
  readonly variableCostPlusPrice: string;
}
type Say = (figures: ProductPricingClaimFigures) => string;
interface Language {
  readonly gap: Record<ProductPricingGap, Say>;
  readonly fullPrice: Record<ProductPricingFullPrice, Say>;
  readonly detail: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  gap: {
    aboveTarget: (f) =>
      `单位制造成本 ${f.unitManufacturingCost} 高于目标成本 ${f.targetCost}，要降低 ${f.costGap} 才能达到目标利润。`,
    withinTarget: (f) =>
      `单位制造成本 ${f.unitManufacturingCost} 不高于目标成本 ${f.targetCost}，按目标价格能达到目标利润。`,
  },
  fullPrice: {
    aboveMarket: (f) => `完全成本加成价格 ${f.fullCostPlusPrice} 高于目标价格 ${f.targetPrice}。`,
    notAboveMarket: (f) =>
      `完全成本加成价格 ${f.fullCostPlusPrice} 不高于目标价格 ${f.targetPrice}。`,
  },
  detail: (f) =>
    `单位变动成本 ${f.unitVariableCost}，变动成本加成价格 ${f.variableCostPlusPrice}。`,
  teaching: [
    "完全成本加成法以单位制造成本为基数加成定价，加成要弥补销售和管理费用并提供利润。",
    "变动成本加成法以单位变动成本为基数加成定价，加成要弥补全部固定成本并提供利润。",
    "目标成本法从市场可接受的目标价格出发，减去目标利润得到目标成本，单位成本高于目标成本的部分就是要降低的成本。",
  ],
};

const en: Language = {
  gap: {
    aboveTarget: (f) =>
      `The unit manufacturing cost of ${f.unitManufacturingCost} is above the target cost of ${f.targetCost}, so it must fall by ${f.costGap} to reach the target profit.`,
    withinTarget: (f) =>
      `The unit manufacturing cost of ${f.unitManufacturingCost} is not above the target cost of ${f.targetCost}, so the target price earns the target profit.`,
  },
  fullPrice: {
    aboveMarket: (f) =>
      `The full-cost-plus price of ${f.fullCostPlusPrice} is above the target price of ${f.targetPrice}.`,
    notAboveMarket: (f) =>
      `The full-cost-plus price of ${f.fullCostPlusPrice} is not above the target price of ${f.targetPrice}.`,
  },
  detail: (f) =>
    `Unit variable cost ${f.unitVariableCost}; variable-cost-plus price ${f.variableCostPlusPrice}.`,
  teaching: [
    "Full-cost-plus pricing adds a markup to unit manufacturing cost; the markup must cover selling and administrative costs and give a profit.",
    "Variable-cost-plus pricing adds a markup to unit variable cost; the markup must cover all fixed costs and give a profit.",
    "Target costing starts from the price the market will accept and deducts the target profit to get the target cost; any unit cost above it must be cut.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const productPricingTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings. */
export type ProductPricingClaimSource = Omit<ProductPricingClaimFigures, "targetPrice">;

/**
 * The figures the sentences quote: the result's amounts and the target price (a normalised
 * two-place text), each passed through `format` (the page groups digits).
 */
export function productPricingClaimFigures(
  result: ProductPricingClaimSource,
  targetPrice: string,
  format: (value: string) => string = (value) => value,
): ProductPricingClaimFigures {
  return {
    unitManufacturingCost: format(result.unitManufacturingCost),
    targetCost: format(result.targetCost),
    costGap: format(result.costGap),
    fullCostPlusPrice: format(result.fullCostPlusPrice),
    targetPrice: format(targetPrice),
    unitVariableCost: format(result.unitVariableCost),
    variableCostPlusPrice: format(result.variableCostPlusPrice),
  };
}

/** The claim sentences — the cost gap, then the full-cost-plus price — and the detail sentence. */
export function productPricingClaimText(
  language: ClaimLanguage,
  claims: ProductPricingClaims,
  figures: ProductPricingClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.gap[claims.gap](figures),
    table.fullPrice[claims.fullPrice](figures),
    table.detail(figures),
  ];
}
