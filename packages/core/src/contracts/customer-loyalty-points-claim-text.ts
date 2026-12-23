import type { CustomerLoyaltyPointsFigures } from "./customer-loyalty-points-calc.ts";
import type {
  CustomerLoyaltyPointsAllocation,
  CustomerLoyaltyPointsClaims,
  CustomerLoyaltyPointsRedemption,
} from "./customer-loyalty-points-claims.ts";
import {
  type CustomerLoyaltyPointsField,
  type CustomerLoyaltyPointsInput,
  customerLoyaltyPointsFields,
  customerLoyaltyPointsFieldText,
} from "./customer-loyalty-points-fields.ts";

// FAMA-92 (D1347, S63 rule 31, D1253 ②): the facts, method and claim sentences and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama92.py: FACTS, METHOD, ALLOCATION, REDEMPTION, TEACH) counts them. The page, the
// demo answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every figure quoted is non-negative and passed through the caller's `format`.

export type ClaimLanguage = "zh" | "en";
const quotedKeys = [
  "pointsStandalonePrice",
  "standaloneTotal",
  "goodsAllocated",
  "pointsAllocated",
  "cumulativeRevenue",
  "currentRevenue",
  "contractLiability",
] as const;
/** The shown results the sentences quote. */
export type CustomerLoyaltyPointsClaimSource = Pick<
  CustomerLoyaltyPointsFigures,
  (typeof quotedKeys)[number]
>;
/** The eight inputs as the page echoes them and the quoted results, formatted for the language. */
export type CustomerLoyaltyPointsClaimFigures = Readonly<
  Record<CustomerLoyaltyPointsField | (typeof quotedKeys)[number], string>
>;
type Figures = CustomerLoyaltyPointsClaimFigures;
interface Language {
  readonly facts: (f: Figures) => string;
  readonly allocation: Record<CustomerLoyaltyPointsAllocation, (f: Figures) => string>;
  readonly redemption: Record<CustomerLoyaltyPointsRedemption, (f: Figures) => string>;
  readonly method: (f: Figures) => string;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `合同价款 ${f.contractPrice}；商品单独售价 ${f.goodsStandalonePrice}；授予积分 ${f.pointsGranted} 分，每分单独售价 ${f.pointValue}，预计兑换率 ${f.expectedRedemptionRate}%；截至期末已兑换 ${f.pointsRedeemed} 分，预计兑换总数 ${f.expectedTotalRedemption} 分；以前期间已确认积分收入 ${f.priorPointsRevenue}。`,
  allocation: {
    discounted: (f) =>
      `合同价款 ${f.contractPrice} 低于商品与积分的单独售价之和 ${f.standaloneTotal}，折扣按单独售价比例分摊：商品分得 ${f.goodsAllocated}，积分分得 ${f.pointsAllocated}。`,
    atStandalone: (f) =>
      `合同价款 ${f.contractPrice} 等于商品与积分的单独售价之和 ${f.standaloneTotal}：商品分得 ${f.goodsAllocated}，积分分得 ${f.pointsAllocated}，各为其单独售价。`,
    premium: (f) =>
      `合同价款 ${f.contractPrice} 高于商品与积分的单独售价之和 ${f.standaloneTotal}，溢价按单独售价比例分摊：商品分得 ${f.goodsAllocated}，积分分得 ${f.pointsAllocated}。`,
  },
  redemption: {
    none: (f) =>
      `截至期末尚无积分兑换：本期不确认积分收入，分摊至积分的 ${f.pointsAllocated} 全部留在合同负债中。`,
    partial: (f) =>
      `按已兑换 ${f.pointsRedeemed} 分占预计兑换总数 ${f.expectedTotalRedemption} 分的比例确认收入：累计 ${f.cumulativeRevenue}，本期 ${f.currentRevenue}，合同负债余额 ${f.contractLiability}。`,
    complete: (f) =>
      `预计兑换的积分已全部兑换：分摊至积分的 ${f.pointsAllocated} 全部确认为收入，本期 ${f.currentRevenue}，合同负债余额 0.00。`,
  },
  method: (f) => `积分的单独售价为 ${f.pointsStandalonePrice}。`,
  teaching: [
    "授予客户的奖励积分向客户提供了一项重大权利，构成单项履约义务。",
    "交易价格按商品与积分单独售价的相对比例分摊；积分的单独售价考虑了预计兑换的可能性。",
    "分摊至积分的金额先确认为合同负债，在积分兑换时按已兑换积分占预计兑换总数的比例确认收入。",
  ],
};

const en: Language = {
  facts: (f) =>
    `Contract price ${f.contractPrice}; goods stand-alone price ${f.goodsStandalonePrice}; ${f.pointsGranted} points granted at ${f.pointValue} each, expected redemption ${f.expectedRedemptionRate}%; ${f.pointsRedeemed} redeemed of ${f.expectedTotalRedemption} expected in total; points revenue recognised before ${f.priorPointsRevenue}.`,
  allocation: {
    discounted: (f) =>
      `The contract price ${f.contractPrice} is below the total stand-alone price ${f.standaloneTotal}, so the discount is shared in proportion: goods get ${f.goodsAllocated}, points get ${f.pointsAllocated}.`,
    atStandalone: (f) =>
      `The contract price ${f.contractPrice} equals the total stand-alone price ${f.standaloneTotal}: goods get ${f.goodsAllocated} and points get ${f.pointsAllocated}, each its own stand-alone price.`,
    premium: (f) =>
      `The contract price ${f.contractPrice} exceeds the total stand-alone price ${f.standaloneTotal}, so the premium is shared in proportion: goods get ${f.goodsAllocated}, points get ${f.pointsAllocated}.`,
  },
  redemption: {
    none: (f) =>
      `No points have been redeemed: no points revenue this period, and all ${f.pointsAllocated} allocated to the points stays a contract liability.`,
    partial: (f) =>
      `Revenue follows ${f.pointsRedeemed} redeemed of ${f.expectedTotalRedemption} expected points: ${f.cumulativeRevenue} to date, ${f.currentRevenue} this period, and a contract liability of ${f.contractLiability}.`,
    complete: (f) =>
      `All expected points have been redeemed: the ${f.pointsAllocated} allocated to the points is all revenue, ${f.currentRevenue} this period, and the contract liability is 0.00.`,
  },
  method: (f) => `The points' stand-alone price is ${f.pointsStandalonePrice}.`,
  teaching: [
    "Loyalty points give the customer a material right, which is a separate performance obligation.",
    "The transaction price is allocated by the relative stand-alone prices of the goods and the points; the points' price reflects the likelihood of redemption.",
    "The amount allocated to the points is a contract liability, recognised as revenue in proportion to the points redeemed over the total expected redemptions.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const customerLoyaltyPointsTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The facts sentence: the eight inputs as the answers give them after the opening. */
export const customerLoyaltyPointsFactsText = (language: ClaimLanguage, figures: Figures) =>
  words[language].facts(figures);

/** The method sentence the answers give after the facts: the points' stand-alone price. */
export const customerLoyaltyPointsMethodText = (language: ClaimLanguage, figures: Figures) =>
  words[language].method(figures);

/** The typed inputs as the page echoes them and the shown results, each passed through `format`. */
export function customerLoyaltyPointsClaimFigures(
  result: CustomerLoyaltyPointsClaimSource,
  input: CustomerLoyaltyPointsInput,
  format: (value: string) => string = (value) => value,
): CustomerLoyaltyPointsClaimFigures {
  const inputs = customerLoyaltyPointsFields.map((field) => [
    field,
    customerLoyaltyPointsFieldText(field, input[field]),
  ]);
  const quoted = quotedKeys.map((key) => [key, result[key]]);
  const entries = [...inputs, ...quoted].map(([key, value]) => [key, format(value as string)]);
  return Object.fromEntries(entries) as CustomerLoyaltyPointsClaimFigures;
}
/** The two claim sentences: how the price is allocated, then how far points are redeemed. */
export function customerLoyaltyPointsClaimText(
  language: ClaimLanguage,
  claims: CustomerLoyaltyPointsClaims,
  figures: CustomerLoyaltyPointsClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [say.allocation[claims.allocation](figures), say.redemption[claims.redemption](figures)];
}
