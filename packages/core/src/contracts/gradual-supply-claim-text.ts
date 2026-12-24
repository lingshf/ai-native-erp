import type { GradualSupplyFigures } from "./gradual-supply-calc.ts";
import type {
  GradualSupplyCheaper,
  GradualSupplyClaims,
  GradualSupplyTradeOff,
} from "./gradual-supply-claims.ts";
import {
  type GradualSupplyField,
  type GradualSupplyInput,
  gradualSupplyFields,
  gradualSupplyFieldText,
} from "./gradual-supply-fields.ts";
import { groupedDecimal } from "./grouped-decimal.ts";

// FAMA-95 (D1353, S63 rule 31, D1253 ②): the facts, method and claim sentences and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama95.py: FACTS, METHOD, CHEAPER, TRADE, TEACH) counts them. The page, the demo
// answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every quoted figure is grouped by `format`, as the page and the answers show it.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote: both columns. */
export type GradualSupplyClaimSource = Pick<GradualSupplyFigures, "make" | "buy">;
const quotedKeys = [
  "makeLot",
  "deliveryDays",
  "makeInventoryCost",
  "makeAcquisitionCost",
  "makeTotalCost",
  "buyLot",
  "buyInventoryCost",
  "buyAcquisitionCost",
  "buyTotalCost",
] as const;
/** The eight inputs and the quoted results, formatted for the language. */
export type GradualSupplyClaimFigures = Readonly<
  Record<GradualSupplyField | (typeof quotedKeys)[number], string>
>;
type Say = (figures: GradualSupplyClaimFigures) => string;
interface Language {
  readonly facts: Say;
  readonly method: Say;
  readonly cheaper: Record<GradualSupplyCheaper, string>;
  readonly tradeOff: Record<GradualSupplyTradeOff, string>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `年需要量 ${f.annualDemand} 件，每日耗用 ${f.dailyUsage}，储存变动成本率 ${f.carryingRate}%；自制每次生产准备成本 ${f.setupCost}、单位成本 ${f.makeUnitCost}、日产量 ${f.dailyOutput}；外购每次订货成本 ${f.orderCost}、单价 ${f.buyUnitPrice}。`,
  method: (f) =>
    `自制按陆续供应模型：经济批量 ${f.makeLot}，每批送货 ${f.deliveryDays} 天，存货相关总成本 ${f.makeInventoryCost}，购置成本 ${f.makeAcquisitionCost}，总成本 ${f.makeTotalCost}。外购按基本模型：经济订货量 ${f.buyLot}，存货相关总成本 ${f.buyInventoryCost}，购置成本 ${f.buyAcquisitionCost}，总成本 ${f.buyTotalCost}。`,
  cheaper: {
    make: "自制的总成本低于外购。",
    buy: "外购的总成本低于自制。",
    same: "自制与外购的总成本相同。",
  },
  tradeOff: {
    yes: "一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    no: "一个方案的购置成本与存货相关总成本都不高于另一个。",
  },
  teaching: [
    "边送货边耗用时，最高库存 = 经济批量 × (1 − d/p)，d 为每日耗用量，p 为日产量。",
    "经济批量 = √(2KD ÷ (Kc(1 − d/p)))，存货相关总成本 = √(2KDKc(1 − d/p))，K 为每次生产准备成本，D 为年需要量，Kc 为单位储存变动成本。",
    "外购按基本模型计算；自制与外购比较购置成本与存货相关总成本之和。",
  ],
};

const en: Language = {
  facts: (f) =>
    `Annual demand ${f.annualDemand}, daily usage ${f.dailyUsage}, carrying rate ${f.carryingRate}%; make: setup cost ${f.setupCost} per run, unit cost ${f.makeUnitCost}, daily output ${f.dailyOutput}; buy: order cost ${f.orderCost}, unit price ${f.buyUnitPrice}.`,
  method: (f) =>
    `Make (gradual supply): lot ${f.makeLot}, delivered over ${f.deliveryDays} days, inventory cost ${f.makeInventoryCost}, acquisition cost ${f.makeAcquisitionCost}, total ${f.makeTotalCost}. Buy (basic model): order quantity ${f.buyLot}, inventory cost ${f.buyInventoryCost}, acquisition cost ${f.buyAcquisitionCost}, total ${f.buyTotalCost}.`,
  cheaper: {
    make: "Making costs less in total than buying.",
    buy: "Buying costs less in total than making.",
    same: "Making and buying cost the same in total.",
  },
  tradeOff: {
    yes: "One option costs less to acquire and the other less to hold, so the totals are compared.",
    no: "One option is no higher on both acquisition and inventory cost.",
  },
  teaching: [
    "When stock arrives while it is used, peak stock = lot × (1 − d/p), with d daily usage and p daily output.",
    "Economic lot = √(2KD ÷ (Kc(1 − d/p))) and inventory cost = √(2KDKc(1 − d/p)), with K setup cost, D annual demand and Kc carrying cost per unit.",
    "Buying follows the basic model; the options are compared on acquisition plus inventory cost.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const gradualSupplyTeaching = (language: ClaimLanguage) => words[language].teaching;

const quoted = ({
  make,
  buy,
}: GradualSupplyClaimSource): Record<(typeof quotedKeys)[number], string> => ({
  makeLot: make.lot,
  deliveryDays: make.deliveryDays,
  makeInventoryCost: make.inventoryCost,
  makeAcquisitionCost: make.acquisitionCost,
  makeTotalCost: make.totalCost,
  buyLot: buy.lot,
  buyInventoryCost: buy.inventoryCost,
  buyAcquisitionCost: buy.acquisitionCost,
  buyTotalCost: buy.totalCost,
});

/** The figures the sentences quote: the inputs as canonical text and the shown results, grouped. */
export function gradualSupplyClaimFigures(
  result: GradualSupplyClaimSource,
  input: GradualSupplyInput,
  format: (value: string) => string = groupedDecimal,
): GradualSupplyClaimFigures {
  const inputs = gradualSupplyFields.map((field): [string, string] => [
    field,
    gradualSupplyFieldText(field, input[field]),
  ]);
  const entries = [...inputs, ...Object.entries(quoted(result))].map(([key, value]) => [
    key,
    format(value),
  ]);
  return Object.fromEntries(entries) as GradualSupplyClaimFigures;
}

/** The facts sentence: the eight inputs as the answers open with them. */
export const gradualSupplyFactsText = (
  language: ClaimLanguage,
  figures: GradualSupplyClaimFigures,
) => words[language].facts(figures);

/** The method sentence: each option's lot, inventory, acquisition and total cost. */
export const gradualSupplyMethodText = (
  language: ClaimLanguage,
  figures: GradualSupplyClaimFigures,
) => words[language].method(figures);

/** The cheaper and tradeOff claims, as the page lists them. */
export function gradualSupplyClaimText(
  language: ClaimLanguage,
  claims: GradualSupplyClaims,
): readonly string[] {
  const table = words[language];
  return [table.cheaper[claims.cheaper], table.tradeOff[claims.tradeOff]];
}
