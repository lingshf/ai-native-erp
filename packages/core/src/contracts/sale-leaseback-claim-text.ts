import type {
  SaleLeasebackClaims,
  SaleLeasebackGainShare,
  SaleLeasebackPricing,
} from "./sale-leaseback-claims.ts";

// FAMA-88 (D1336, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama88.py, PRICING, GAIN_SHARE and TEACHING) counts them. The page, the demo answer
// and the Copilot instruction take their sentences from here, chosen only by `result.claims`.
// Every amount is non-negative; the pricing sentences do not quote fair value (the facts do).

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface SaleLeasebackClaimFigures {
  readonly carryingAmount: string;
  readonly price: string;
  /** E = |P − FV|. */
  readonly offMarketAmount: string;
  readonly marketValue: string;
  readonly totalGain: string;
  readonly recognisedGain: string;
  readonly retainedGain: string;
}
type Figures = SaleLeasebackClaimFigures;
interface Language {
  readonly pricing: Record<SaleLeasebackPricing, (f: Figures) => string>;
  readonly gainShare: Record<SaleLeasebackGainShare, (f: Figures) => string>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  pricing: {
    aboveFair: (f) =>
      `转让价格 ${f.price} 高于资产公允价值，高出的 ${f.offMarketAmount} 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 ${f.marketValue}。`,
    belowFair: (f) =>
      `转让价格 ${f.price} 低于资产公允价值，差额 ${f.offMarketAmount} 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 ${f.marketValue}。`,
    atFair: (f) =>
      `转让价格 ${f.price} 等于资产公允价值，无需调整；租回付款额现值 ${f.marketValue} 即按市场条款计算的金额。`,
    notSale: (f) =>
      `转让不属于销售：继续确认该资产，账面价值 ${f.carryingAmount} 不变；收到的 ${f.price} 确认为金融负债。`,
  },
  gainShare: {
    mostRecognized: (f) =>
      `租回部分 ${f.marketValue} 低于公允价值的一半，转让给出租人的权利占多数：处置利得总额 ${f.totalGain} 中确认 ${f.recognisedGain}，其余 ${f.retainedGain} 属于保留部分，不确认。`,
    mostDeferred: (f) =>
      `租回部分 ${f.marketValue} 高于公允价值的一半，保留的权利占多数：处置利得总额 ${f.totalGain} 中只确认 ${f.recognisedGain}，其余 ${f.retainedGain} 属于保留部分，不确认。`,
    even: (f) =>
      `租回部分 ${f.marketValue} 恰为公允价值的一半：处置利得总额 ${f.totalGain} 中确认 ${f.recognisedGain}，其余 ${f.retainedGain} 属于保留部分，不确认。`,
    notSale: () => "不终止确认资产，不确认使用权资产，也不确认处置利得。",
  },
  teaching: [
    "售后租回中，转让是否属于销售按收入准则中控制权是否转移判断；不属于销售的，卖方继续确认该资产，收到的款项确认为金融负债。",
    "属于销售的，卖方按原账面价值中与租回获得的使用权有关的部分计量使用权资产，只确认转让给出租人的权利有关的利得。",
    "转让价格高于公允价值的部分作为额外融资，低于公允价值的部分作为预付租金，均先按市场条款调整后再计量。",
  ],
};

const en: Language = {
  pricing: {
    aboveFair: (f) =>
      `Price ${f.price} exceeds fair value: the ${f.offMarketAmount} excess is extra financing, a financial liability; market-terms lease value ${f.marketValue}.`,
    belowFair: (f) =>
      `Price ${f.price} is below fair value: the ${f.offMarketAmount} gap is prepaid rent, added to the right-of-use asset; market-terms lease value ${f.marketValue}.`,
    atFair: (f) =>
      `Price ${f.price} equals fair value: no adjustment; the lease value ${f.marketValue} is already at market terms.`,
    notSale: (f) =>
      `The transfer is not a sale: the asset stays at ${f.carryingAmount}; the ${f.price} received is a financial liability.`,
  },
  gainShare: {
    mostRecognized: (f) =>
      `Leaseback ${f.marketValue} is under half of fair value, so most rights pass: of the ${f.totalGain} gain, ${f.recognisedGain} is recognised, ${f.retainedGain} retained.`,
    mostDeferred: (f) =>
      `Leaseback ${f.marketValue} is over half of fair value, so most rights stay: of the ${f.totalGain} gain, only ${f.recognisedGain} is recognised, ${f.retainedGain} retained.`,
    even: (f) =>
      `Leaseback ${f.marketValue} is exactly half of fair value: of the ${f.totalGain} gain, ${f.recognisedGain} is recognised, ${f.retainedGain} retained.`,
    notSale: () => "No derecognition, no right-of-use asset, no gain.",
  },
  teaching: [
    "The sale test is the revenue standard's control test; if it fails, the seller keeps the asset and books the cash as a financial liability.",
    "If it is a sale, the right-of-use asset is the retained share of the carrying amount; only the gain on rights passed to the lessor is recognised.",
    "A price off fair value is adjusted first: any excess is extra financing, any shortfall prepaid rent.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const saleLeasebackTeaching = (language: ClaimLanguage) => words[language].teaching;

/**
 * The typed carrying amount and price (to two places) and the shown result: a sale's figures, or
 * none without a sale, whose sentences quote only the carrying amount and the price.
 */
export interface SaleLeasebackClaimSource {
  readonly carryingAmount: string;
  readonly price: string;
  readonly offMarketAmount?: string;
  readonly marketValue?: string;
  readonly totalGain?: string;
  readonly recognisedGain?: string;
  readonly retainedGain?: string;
}

/**
 * The figures the sentences quote, each decimal passed through `format` (the page groups digits);
 * a figure the source lacks (no sale) is empty, as no sentence for it reads it.
 */
export function saleLeasebackClaimFigures(
  source: SaleLeasebackClaimSource,
  format: (value: string) => string = (value) => value,
): SaleLeasebackClaimFigures {
  const read = (value: string | undefined) => (value === undefined ? "" : format(value));
  return {
    carryingAmount: read(source.carryingAmount),
    price: read(source.price),
    offMarketAmount: read(source.offMarketAmount),
    marketValue: read(source.marketValue),
    totalGain: read(source.totalGain),
    recognisedGain: read(source.recognisedGain),
    retainedGain: read(source.retainedGain),
  };
}

/** The two claim sentences, the pricing first, then the gain's split. */
export function saleLeasebackClaimText(
  language: ClaimLanguage,
  claims: SaleLeasebackClaims,
  figures: SaleLeasebackClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [say.pricing[claims.pricing](figures), say.gainShare[claims.gainShare](figures)];
}
