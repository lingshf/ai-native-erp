import type { SalesWithRightOfReturnFigures } from "./sales-with-right-of-return-calc.ts";
import type {
  SalesWithRightOfReturnClaims,
  SalesWithRightOfReturnReestimate,
  SalesWithRightOfReturnSettlement,
} from "./sales-with-right-of-return-claims.ts";
import {
  type SalesWithRightOfReturnField,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnFields,
  salesWithRightOfReturnFieldText,
} from "./sales-with-right-of-return-fields.ts";

// FAMA-94 (D1352, S63 rule 31, D1253 ②): the facts, method, claim and total sentences and the
// teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama94.py: FACTS, METHOD, REESTIMATE, SETTLEMENT, CLOSE, TEACH) counts them. The page,
// the demo answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every figure quoted is non-negative and passed through the caller's `format`:
// the four signed adjustments are quoted by their size, the sentence giving the direction.

export type ClaimLanguage = "zh" | "en";
/** The shown results quoted as they are; none is ever negative. */
const plainKeys = [
  "refundLiabilityAtSale",
  "returnAssetAtSale",
  "revenueAtSale",
  "costAtSale",
  "refundLiability",
  "returnAsset",
  "refundsPaid",
  "returnedGoodsCost",
  "cumulativeRevenue",
  "cumulativeCost",
] as const;
/** The shown results that may be negative, quoted without their sign. */
const sizeKeys = [
  "refundLiabilityChange",
  "returnAssetChange",
  "refundLiabilityLeft",
  "returnAssetLeft",
] as const;
type QuotedKey = (typeof plainKeys)[number] | (typeof sizeKeys)[number];
/** The shown results the sentences quote. */
export type SalesWithRightOfReturnClaimSource = Pick<SalesWithRightOfReturnFigures, QuotedKey>;
/** The six inputs as the page echoes them and the quoted results, formatted for the language. */
export type SalesWithRightOfReturnClaimFigures = Readonly<
  Record<SalesWithRightOfReturnField | QuotedKey, string>
>;
type Figures = SalesWithRightOfReturnClaimFigures;
interface Language {
  readonly facts: (f: Figures) => string;
  readonly method: (f: Figures) => string;
  readonly reestimate: Record<SalesWithRightOfReturnReestimate, (f: Figures) => string>;
  readonly settlement: Record<SalesWithRightOfReturnSettlement, (f: Figures) => string>;
  readonly total: (f: Figures) => string;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `销售 ${f.quantitySold} 件，单位售价 ${f.unitPrice}，单位成本 ${f.unitCost}；销售时预计退货率 ${f.expectedReturnRate}%，资产负债表日重估退货率 ${f.revisedReturnRate}%；退货期满实际退货 ${f.unitsReturned} 件。`,
  method: (f) =>
    `销售时确认应付退货款 ${f.refundLiabilityAtSale}、应收退货成本 ${f.returnAssetAtSale}，确认收入 ${f.revenueAtSale}、成本 ${f.costAtSale}。`,
  reestimate: {
    lower: (f) =>
      `资产负债表日退货率由 ${f.expectedReturnRate}% 下调为 ${f.revisedReturnRate}%：应付退货款减少 ${f.refundLiabilityChange}，增加收入；应收退货成本减少 ${f.returnAssetChange}，增加成本。`,
    unchanged: (f) =>
      `资产负债表日退货率仍为 ${f.revisedReturnRate}%：应付退货款 ${f.refundLiability} 与应收退货成本 ${f.returnAsset} 不作调整。`,
    higher: (f) =>
      `资产负债表日退货率由 ${f.expectedReturnRate}% 上调为 ${f.revisedReturnRate}%：应付退货款增加 ${f.refundLiabilityChange}，冲减收入；应收退货成本增加 ${f.returnAssetChange}，冲减成本。`,
  },
  settlement: {
    fewer: (f) =>
      `实际退货 ${f.unitsReturned} 件，少于按 ${f.revisedReturnRate}% 预计的数量：退还价款 ${f.refundsPaid}，应付退货款余下的 ${f.refundLiabilityLeft} 确认为收入；收回商品成本 ${f.returnedGoodsCost}，应收退货成本余下的 ${f.returnAssetLeft} 结转为成本。`,
    asExpected: (f) =>
      `实际退货 ${f.unitsReturned} 件，与按 ${f.revisedReturnRate}% 预计的数量相同：应付退货款 ${f.refundLiability} 正好用于退还价款，应收退货成本 ${f.returnAsset} 正好转为收回的商品，收入与成本不再调整。`,
    more: (f) =>
      `实际退货 ${f.unitsReturned} 件，多于按 ${f.revisedReturnRate}% 预计的数量：退还价款 ${f.refundsPaid} 超过应付退货款 ${f.refundLiability}，差额 ${f.refundLiabilityLeft} 冲减收入；收回商品成本 ${f.returnedGoodsCost} 超过应收退货成本 ${f.returnAsset}，差额 ${f.returnAssetLeft} 冲减成本。`,
  },
  total: (f) => `退货期满累计确认收入 ${f.cumulativeRevenue}、成本 ${f.cumulativeCost}。`,
  teaching: [
    "附有销售退回条款的销售，按预期有权收取的对价确认收入，预计退回部分确认为应付退货款。",
    "预计退回商品的成本确认为应收退货成本，其余结转为营业成本。",
    "每个资产负债表日重估退货率，退货期满按实际退货结算，差额都调整收入与成本。",
  ],
};

const en: Language = {
  facts: (f) =>
    `${f.quantitySold} units sold at ${f.unitPrice}, unit cost ${f.unitCost}; return rate ${f.expectedReturnRate}% at sale, ${f.revisedReturnRate}% at the balance sheet date; ${f.unitsReturned} units returned.`,
  method: (f) =>
    `At sale: refund liability ${f.refundLiabilityAtSale}, return asset ${f.returnAssetAtSale}, revenue ${f.revenueAtSale}, cost ${f.costAtSale}.`,
  reestimate: {
    lower: (f) =>
      `The rate is revised down from ${f.expectedReturnRate}% to ${f.revisedReturnRate}%: the refund liability and return asset drop by ${f.refundLiabilityChange} and ${f.returnAssetChange}, added to revenue and cost.`,
    unchanged: (f) =>
      `The rate stays at ${f.revisedReturnRate}%: the refund liability ${f.refundLiability} and return asset ${f.returnAsset} are unchanged.`,
    higher: (f) =>
      `The rate is revised up from ${f.expectedReturnRate}% to ${f.revisedReturnRate}%: the refund liability and return asset grow by ${f.refundLiabilityChange} and ${f.returnAssetChange}, taken off revenue and cost.`,
  },
  settlement: {
    fewer: (f) =>
      `Fewer than expected at ${f.revisedReturnRate}% came back: after refunds of ${f.refundsPaid}, the remaining liability ${f.refundLiabilityLeft} becomes revenue; after goods back at cost ${f.returnedGoodsCost}, the remaining asset ${f.returnAssetLeft} becomes cost.`,
    asExpected: (f) =>
      `As many as expected at ${f.revisedReturnRate}% came back: the liability ${f.refundLiability} covers the refunds and the asset ${f.returnAsset} becomes the goods taken back; no further change.`,
    more: (f) =>
      `More than expected at ${f.revisedReturnRate}% came back: refunds of ${f.refundsPaid} exceed the liability ${f.refundLiability} by ${f.refundLiabilityLeft}, taken off revenue; goods back at cost ${f.returnedGoodsCost} exceed the asset ${f.returnAsset} by ${f.returnAssetLeft}, taken off cost.`,
  },
  total: (f) => `In total, revenue is ${f.cumulativeRevenue} and cost ${f.cumulativeCost}.`,
  teaching: [
    "With a right of return, revenue is the consideration expected to be kept; expected refunds are a refund liability.",
    "The cost of goods expected back is a return asset; the rest goes to cost of sales.",
    "The rate is re-estimated at each balance sheet date and actual returns are settled at the end, each change going to revenue and cost.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const salesWithRightOfReturnTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The facts sentence: the six inputs as the answers give them after the opening. */
export const salesWithRightOfReturnFactsText = (language: ClaimLanguage, figures: Figures) =>
  words[language].facts(figures);

/** The method sentence the answers give after the facts: the four figures at sale. */
export const salesWithRightOfReturnMethodText = (language: ClaimLanguage, figures: Figures) =>
  words[language].method(figures);

/** The answers' last sentence: the revenue and cost recognised in total. */
export const salesWithRightOfReturnTotalText = (language: ClaimLanguage, figures: Figures) =>
  words[language].total(figures);

/** A shown figure without its minus sign. */
const size = (value: string) => (value.startsWith("-") ? value.slice(1) : value);

/** The typed inputs as the page echoes them and the shown results, each passed through `format`. */
export function salesWithRightOfReturnClaimFigures(
  result: SalesWithRightOfReturnClaimSource,
  input: SalesWithRightOfReturnInput,
  format: (value: string) => string = (value) => value,
): SalesWithRightOfReturnClaimFigures {
  const inputs = salesWithRightOfReturnFields.map((field) => [
    field,
    salesWithRightOfReturnFieldText(field, input[field]),
  ]);
  const plain = plainKeys.map((key) => [key, result[key]]);
  const sizes = sizeKeys.map((key) => [key, size(result[key])]);
  const entries = [...inputs, ...plain, ...sizes].map(([key, value]) => [
    key,
    format(value as string),
  ]);
  return Object.fromEntries(entries) as SalesWithRightOfReturnClaimFigures;
}

/** The two claim sentences: how the rate was revised, then how the returns were settled. */
export function salesWithRightOfReturnClaimText(
  language: ClaimLanguage,
  claims: SalesWithRightOfReturnClaims,
  figures: SalesWithRightOfReturnClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [say.reestimate[claims.reestimate](figures), say.settlement[claims.settlement](figures)];
}
