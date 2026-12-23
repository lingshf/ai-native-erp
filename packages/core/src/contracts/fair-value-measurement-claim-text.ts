import type {
  FairValueMeasurementBasis,
  FairValueMeasurementClaims,
} from "./fair-value-measurement-claims.ts";
import {
  type FairValueMeasurementInput,
  type FairValueMeasurementMarket,
  fairValueMeasurementFieldText,
  fairValueMeasurementOtherMarket,
} from "./fair-value-measurement-fields.ts";

// FAMA-82 (D1321 ⑤, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama82.py, CLAIM and TEACHING) counts them. The page, the demo answer and the
// Copilot instruction take their sentences from here, chosen only by `result.claims`.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface FairValueMeasurementClaimFigures {
  /** M and O: the market used and the other market. */
  readonly market: FairValueMeasurementMarket;
  readonly other: FairValueMeasurementMarket;
  /** P and C: the price and transport costs of the market used. */
  readonly price: string;
  readonly transportCost: string;
  /** N and NO: the two nets. */
  readonly net: string;
  readonly otherNet: string;
  /** FV and FO: the two prices less transport; FV is the fair value. */
  readonly fairValue: string;
  readonly otherPriceLessTransport: string;
}
type Say = (f: FairValueMeasurementClaimFigures) => string;
interface Language {
  readonly basis: Record<FairValueMeasurementBasis, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  basis: {
    principal: (f) =>
      `市场 ${f.market} 是主要市场，按其价格 ${f.price} 减运输费用 ${f.transportCost} 计量，公允价值 ${f.fairValue}；本市场的净额 ${f.net} 也不低于市场 ${f.other} 的 ${f.otherNet}。`,
    principalOverAdvantageous: (f) =>
      `市场 ${f.market} 是主要市场，按其价格 ${f.price} 减运输费用 ${f.transportCost} 计量，公允价值 ${f.fairValue}；市场 ${f.other} 的净额 ${f.otherNet} 虽高于本市场的 ${f.net}，有主要市场时仍用主要市场。`,
    mostAdvantageous: (f) =>
      `没有主要市场，市场 ${f.market} 扣除交易费用和运输费用后的净额 ${f.net} 高于市场 ${f.other} 的 ${f.otherNet}，是最有利市场；公允价值为其价格 ${f.price} 减运输费用 ${f.transportCost}，即 ${f.fairValue}，不低于市场 ${f.other} 的 ${f.otherPriceLessTransport}。`,
    mostAdvantageousNotHighest: (f) =>
      `没有主要市场，市场 ${f.market} 扣除交易费用和运输费用后的净额 ${f.net} 高于市场 ${f.other} 的 ${f.otherNet}，是最有利市场；公允价值为其价格 ${f.price} 减运输费用 ${f.transportCost}，即 ${f.fairValue}，低于市场 ${f.other} 的 ${f.otherPriceLessTransport}：交易费用只用来选市场，不计入公允价值。`,
  },
  teaching: [
    "公允价值是市场参与者在计量日发生的有序交易中，出售一项资产所能收到的价格。",
    "有主要市场（交易量和交易活跃程度最高的市场）时按主要市场的价格计量；没有主要市场时，按扣除交易费用和运输费用后能以最高金额出售资产的最有利市场的价格计量。",
    "交易费用只用来比较市场，不调整公允价值；运输费用要从价格中扣除。",
  ],
};

const en: Language = {
  basis: {
    principal: (f) =>
      `Market ${f.market} is the principal market, so fair value is its ${f.price} price less ${f.transportCost} transport, ${f.fairValue}; its ${f.net} net is also not below market ${f.other}'s ${f.otherNet}.`,
    principalOverAdvantageous: (f) =>
      `Market ${f.market} is the principal market, so fair value is its ${f.price} price less ${f.transportCost} transport, ${f.fairValue}; market ${f.other}'s ${f.otherNet} net beats its ${f.net}, but the principal market still applies.`,
    mostAdvantageous: (f) =>
      `With no principal market, market ${f.market} is the most advantageous: its ${f.net} net after transaction and transport costs beats market ${f.other}'s ${f.otherNet}. Fair value is its ${f.price} price less ${f.transportCost} transport, ${f.fairValue}, not below market ${f.other}'s ${f.otherPriceLessTransport}.`,
    mostAdvantageousNotHighest: (f) =>
      `With no principal market, market ${f.market} is the most advantageous: its ${f.net} net after transaction and transport costs beats market ${f.other}'s ${f.otherNet}. Fair value is its ${f.price} price less ${f.transportCost} transport, ${f.fairValue}, below market ${f.other}'s ${f.otherPriceLessTransport}: transaction costs only pick the market and are not part of fair value.`,
  },
  teaching: [
    "Fair value is the price received to sell an asset in an orderly transaction between market participants at the measurement date.",
    "It uses the principal market (the greatest volume and level of activity) or, without one, the most advantageous market: the one that nets the most after transaction and transport costs.",
    "Transaction costs only compare markets and do not adjust fair value; transport costs are deducted from the price.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const fairValueMeasurementTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read: the market used and the four derived amounts. */
export interface FairValueMeasurementClaimSource {
  readonly market: FairValueMeasurementMarket;
  readonly netA: string;
  readonly netB: string;
  readonly priceLessTransportA: string;
  readonly priceLessTransportB: string;
}

/**
 * The figures the sentences quote: the used market's price and transport costs from the input
 * (normalised to two places) and the derived amounts from the result, each amount passed through
 * `format` (the page groups digits). Fair value is the used market's price less transport.
 */
export function fairValueMeasurementClaimFigures(
  result: FairValueMeasurementClaimSource,
  input: FairValueMeasurementInput,
  format: (value: string) => string = (value) => value,
): FairValueMeasurementClaimFigures {
  const { market } = result;
  const other = fairValueMeasurementOtherMarket(market);
  return {
    market,
    other,
    price: format(fairValueMeasurementFieldText(`price${market}`, input[`price${market}`])),
    transportCost: format(
      fairValueMeasurementFieldText(`transportCost${market}`, input[`transportCost${market}`]),
    ),
    net: format(result[`net${market}`]),
    otherNet: format(result[`net${other}`]),
    fairValue: format(result[`priceLessTransport${market}`]),
    otherPriceLessTransport: format(result[`priceLessTransport${other}`]),
  };
}

/** The claim sentence for the result's basis. */
export function fairValueMeasurementClaimText(
  language: ClaimLanguage,
  claims: FairValueMeasurementClaims,
  figures: FairValueMeasurementClaimFigures,
): string {
  return words[language].basis[claims.basis](figures);
}
