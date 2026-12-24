import { groupedDecimal } from "./grouped-decimal.ts";
import type { SafetyStockFigures } from "./safety-stock-calc.ts";
import type {
  SafetyStockClaims,
  SafetyStockLevel,
  SafetyStockStockout,
} from "./safety-stock-claims.ts";
import {
  type SafetyStockField,
  type SafetyStockInput,
  safetyStockFields,
  safetyStockFieldText,
} from "./safety-stock-fields.ts";

// FAMA-93 (D1348, S63 rule 31, D1253 ②): the facts, method and claim sentences and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama93.py: FACTS, METHOD, SAFETY, STOCKOUT, TEACH) counts them. The page, the demo
// answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every quoted figure is grouped by `format`, as the page and the answers show it.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote: the mean and the lowest-cost option. */
export type SafetyStockClaimSource = Pick<SafetyStockFigures, "meanDemand" | "lowest">;
const quotedKeys = [
  "meanDemand",
  "reorderPoint",
  "stockoutCost",
  "carryingCost",
  "totalCost",
  "safetyStock",
  "expectedShortage",
] as const;
/** The thirteen inputs and the quoted results, formatted for the language. */
export type SafetyStockClaimFigures = Readonly<
  Record<SafetyStockField | (typeof quotedKeys)[number], string>
>;
type Say = (figures: SafetyStockClaimFigures) => string;
interface Language {
  readonly facts: Say;
  readonly method: Say;
  readonly safetyStock: Record<SafetyStockLevel, Say>;
  readonly stockout: Record<SafetyStockStockout, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `年订货 ${f.ordersPerYear} 次，单位缺货成本 ${f.stockoutCostPerUnit}，单位年储存变动成本 ${f.carryingCostPerUnit}；交货期内需求量 ${f.demand1}、${f.demand2}、${f.demand3}、${f.demand4}、${f.demand5} 的概率依次为 ${f.probability1}%、${f.probability2}%、${f.probability3}%、${f.probability4}%、${f.probability5}%。`,
  method: (f) =>
    `交货期平均需求 ${f.meanDemand}，再订货点 ${f.reorderPoint}；年缺货成本 ${f.stockoutCost}，保险储备年储存成本 ${f.carryingCost}，合计 ${f.totalCost}。`,
  safetyStock: {
    none: () => "不设保险储备时总成本最低，再订货点就是交货期平均需求。",
    positive: (f) =>
      `保险储备 ${f.safetyStock} 时总成本最低：它的年储存成本低于它减少的年缺货成本。`,
  },
  stockout: {
    none: () => "此时交货期需求超过再订货点的概率为 0，每次期望缺货量为 0。",
    remaining: (f) => `此时仍可能缺货，每次期望缺货量 ${f.expectedShortage}。`,
  },
  teaching: [
    "交货期内需求不确定时，再订货点 = 交货期平均需求 + 保险储备。",
    "年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数，保险储备的储存成本 = 保险储备 × 单位年储存变动成本。",
    "以平均需求及高于它的各需求量依次作再订货点，取两项成本合计最低者。",
  ],
};

const en: Language = {
  facts: (f) =>
    `Orders per year ${f.ordersPerYear}, stockout cost per unit ${f.stockoutCostPerUnit}, annual carrying cost per unit ${f.carryingCostPerUnit}; lead-time demand ${f.demand1}, ${f.demand2}, ${f.demand3}, ${f.demand4}, ${f.demand5} with probabilities ${f.probability1}%, ${f.probability2}%, ${f.probability3}%, ${f.probability4}%, ${f.probability5}%.`,
  method: (f) =>
    `Mean lead-time demand is ${f.meanDemand} and the reorder point ${f.reorderPoint}; annual stockout cost ${f.stockoutCost}, safety stock carrying cost ${f.carryingCost}, total ${f.totalCost}.`,
  safetyStock: {
    none: () =>
      "Total cost is lowest with no safety stock, so the reorder point is the mean lead-time demand.",
    positive: (f) =>
      `Total cost is lowest with ${f.safetyStock} of safety stock: its carrying cost is below the stockout cost it saves.`,
  },
  stockout: {
    none: () =>
      "Demand then exceeds the reorder point with probability 0, so expected shortage is 0.",
    remaining: (f) =>
      `Shortages are still possible: expected shortage per order is ${f.expectedShortage}.`,
  },
  teaching: [
    "With uncertain lead-time demand, reorder point = mean lead-time demand + safety stock.",
    "Annual stockout cost = stockout cost per unit × expected shortage per order × orders per year; carrying cost = safety stock × carrying cost per unit.",
    "The mean and each higher demand level are tried as the reorder point, and the lowest total of the two costs is taken.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const safetyStockTeaching = (language: ClaimLanguage) => words[language].teaching;

const quoted = ({
  meanDemand,
  lowest,
}: SafetyStockClaimSource): Record<(typeof quotedKeys)[number], string> => ({
  meanDemand,
  reorderPoint: lowest.reorderPoint,
  stockoutCost: lowest.stockoutCost,
  carryingCost: lowest.carryingCost,
  totalCost: lowest.totalCost,
  safetyStock: lowest.safetyStock,
  expectedShortage: lowest.expectedShortage,
});

/** The figures the sentences quote: the inputs as canonical text and the shown results, grouped. */
export function safetyStockClaimFigures(
  result: SafetyStockClaimSource,
  input: SafetyStockInput,
  format: (value: string) => string = groupedDecimal,
): SafetyStockClaimFigures {
  const inputs = safetyStockFields.map((field): [string, string] => [
    field,
    safetyStockFieldText(field, input[field]),
  ]);
  const entries = [...inputs, ...Object.entries(quoted(result))].map(([key, value]) => [
    key,
    format(value),
  ]);
  return Object.fromEntries(entries) as SafetyStockClaimFigures;
}

/** The facts sentence: the thirteen inputs as the answers open with them. */
export const safetyStockFactsText = (language: ClaimLanguage, figures: SafetyStockClaimFigures) =>
  words[language].facts(figures);

/** The method sentence: the mean, the reorder point and the lowest option's costs. */
export const safetyStockMethodText = (language: ClaimLanguage, figures: SafetyStockClaimFigures) =>
  words[language].method(figures);

/** The safetyStock and stockout claims, as the page lists them. */
export function safetyStockClaimText(
  language: ClaimLanguage,
  claims: SafetyStockClaims,
  figures: SafetyStockClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.safetyStock[claims.safetyStock](figures), table.stockout[claims.stockout](figures)];
}
